import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../store/dbAdapter.js';
import { requireAuth, requireAdmin, signToken } from '../middleware/auth.js';

const router = express.Router();

// Unified Login for Admin & Staff Portal
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, portalType } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await db.findOne('users', { email: email.trim().toLowerCase() });
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (portalType === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Please use the Staff Portal tab to sign in with a staff account.' });
    }
    const token = signToken(user);
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/auth/me', requireAuth, async (req, res) => {
  const user = await db.findById('users', req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// Staff Management (Admin)
router.get('/staff', requireAuth, async (req, res) => {
  const users = await db.find('users');
  res.json(users.map(({ password, ...u }) => u));
});

router.post('/staff', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role, phone, salary, permissions } = req.body;
    const existing = await db.findOne('users', { email: email.trim().toLowerCase() });
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password || 'staff123', 10);
    const created = await db.create('users', {
      name,
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: role || 'staff',
      phone: phone || '',
      salary: Number(salary) || 15000,
      active: true,
      permissions: permissions || ['pos', 'online_orders', 'sticky_notes', 'attendance']
    });
    const { password: _, ...safe } = created;
    res.status(201).json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/staff/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    } else {
      delete updates.password;
    }
    const updated = await db.updateById('users', req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Staff member not found' });
    const { password: _, ...safe } = updated;
    res.json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/staff/:id', requireAuth, requireAdmin, async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own admin account' });
  }
  const deleted = await db.deleteById('users', req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Staff not found' });
  res.json({ success: true });
});

// Public Customer Auth & Saved Address (for Cafe Crunch Website)
router.post('/public/customer/register', async (req, res) => {
  try {
    const { name, phone, email, password, address, landmark, pincode } = req.body;
    if (!name || !phone || !password) {
      return res.status(400).json({ error: 'Name, phone number, and password are required' });
    }
    const cleanPhone = phone.trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    const customers = await db.find('customers');
    const existing = customers.find(
      (c) => c.phone === cleanPhone || (cleanEmail && c.email?.toLowerCase() === cleanEmail)
    );
    if (existing && existing.password) {
      return res.status(400).json({ error: 'Account already exists with this phone or email. Please log in.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    let customer;
    if (existing) {
      customer = await db.updateById('customers', existing._id, {
        name,
        email: cleanEmail || existing.email,
        password: hashedPassword,
        address: address || existing.address || '',
        landmark: landmark || existing.landmark || '',
        pincode: pincode || existing.pincode || ''
      });
    } else {
      customer = await db.create('customers', {
        name,
        phone: cleanPhone,
        email: cleanEmail,
        password: hashedPassword,
        address: address || '',
        landmark: landmark || '',
        pincode: pincode || '',
        khataBalance: 0,
        totalSpent: 0,
        visits: 0
      });
    }

    const token = signToken({ ...customer, role: 'customer', permissions: [] });
    const { password: _, ...safeCustomer } = customer;
    res.status(201).json({ token, customer: safeCustomer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/public/customer/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Phone/Email and password are required' });
    }
    const clean = identifier.trim().toLowerCase();
    const customers = await db.find('customers');
    const customer = customers.find(
      (c) => c.phone === identifier.trim() || (c.email && c.email.toLowerCase() === clean)
    );
    if (!customer || !customer.password) {
      return res.status(401).json({ error: 'Invalid credentials or account not registered' });
    }
    const valid = await bcrypt.compare(password, customer.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid password' });
    }
    const token = signToken({ ...customer, role: 'customer', permissions: [] });
    const { password: _, ...safeCustomer } = customer;
    res.json({ token, customer: safeCustomer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/public/customer/me', requireAuth, async (req, res) => {
  const customer = await db.findById('customers', req.user.id);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  const { password: _, ...safeCustomer } = customer;
  res.json(safeCustomer);
});

router.put('/public/customer/address', requireAuth, async (req, res) => {
  const { address, landmark, pincode } = req.body;
  const updated = await db.updateById('customers', req.user.id, {
    address: address || '',
    landmark: landmark || '',
    pincode: pincode || ''
  });
  if (!updated) return res.status(404).json({ error: 'Customer not found' });
  const { password: _, ...safeCustomer } = updated;
  res.json(safeCustomer);
});

// Simple Name + Phone Login (no email/password required)
router.post('/public/customer/phone-login', async (req, res) => {
  try {
    const { name, phone } = req.body;
    if (!phone || !phone.trim()) {
      return res.status(400).json({ error: 'Phone number is required' });
    }
    const cleanPhone = phone.trim();
    const customers = await db.find('customers');
    let customer = customers.find((c) => c.phone === cleanPhone);

    if (customer) {
      if (name && name.trim() && customer.name !== name.trim()) {
        customer = await db.updateById('customers', customer._id, { name: name.trim() });
      }
    } else {
      customer = await db.create('customers', {
        name: (name || 'Cafe Crunch Guest').trim(),
        phone: cleanPhone,
        email: '',
        address: '',
        landmark: '',
        pincode: '',
        khataBalance: 0,
        totalSpent: 0,
        visits: 0
      });
    }

    const token = signToken({ ...customer, role: 'customer', permissions: [] });
    const { password: _, ...safeCustomer } = customer;
    res.json({ token, customer: safeCustomer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
