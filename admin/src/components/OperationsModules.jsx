import React, { useState } from 'react';
import {
  Receipt, BarChart3, StickyNote, Briefcase, Settings as SettingsIcon,
  Shield, Pin, Trash2, Download, Plus, Clock, CheckCircle2, Search
} from 'lucide-react';
import { apiFetch } from '../api';
import ReceiptModal from './ReceiptModal';

export function BillsHistory({ bills, settings }) {
  const [search, setSearch] = useState('');
  const [selectedBill, setSelectedBill] = useState(null);

  const filtered = bills.filter((b) =>
    b.billNumber.toLowerCase().includes(search.toLowerCase()) ||
    (b.customerName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Receipt className="w-5 h-5 text-amber-400" /> Bills & Invoice History
        </h2>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bill # or customer..."
            className="pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs"
          />
        </div>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-950 text-slate-400 uppercase">
            <tr>
              <th className="p-4">Bill #</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Type</th>
              <th className="p-4">Payment</th>
              <th className="p-4">GST</th>
              <th className="p-4">Total</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((b) => (
              <tr key={b._id} className="hover:bg-white/[0.02]">
                <td className="p-4 font-mono font-bold text-amber-400">{b.billNumber}</td>
                <td className="p-4 font-semibold text-white">{b.customerName}</td>
                <td className="p-4 uppercase text-slate-400">{b.type} {b.tableNumber}</td>
                <td className="p-4 uppercase">{b.paymentMethod}</td>
                <td className="p-4 text-slate-400">₹{Number(b.gstAmount || 0).toFixed(2)}</td>
                <td className="p-4 font-extrabold text-white">₹{Number(b.grandTotal).toFixed(2)}</td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => setSelectedBill(b)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 font-bold hover:bg-amber-500/30"
                  >
                    Print / Share / PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ReceiptModal bill={selectedBill} settings={settings} onClose={() => setSelectedBill(null)} />
    </div>
  );
}

export function ReportsModule({ reports }) {
  function exportCSV() {
    const rows = [
      ['Bill Number', 'Date', 'Customer', 'Type', 'Payment', 'Subtotal', 'Discount', 'GST', 'Grand Total'],
      ...(reports?.bills || []).map((b) => [
        b.billNumber, b.createdAt, b.customerName, b.type, b.paymentMethod,
        b.subtotal, b.discountAmount, b.gstAmount, b.grandTotal
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cafe-crunch-sales-report.csv`;
    a.click();
  }

  if (!reports) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-amber-400" /> Sales & GST Reports
        </h2>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {[
          { label: 'Daily Report (Today)', data: reports.daily },
          { label: 'Weekly Report (7 Days)', data: reports.weekly },
          { label: 'Monthly Report (30 Days)', data: reports.monthly }
        ].map((card) => (
          <div key={card.label} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-2">
            <p className="text-xs font-bold text-slate-400 uppercase">{card.label}</p>
            <p className="text-2xl font-extrabold text-white">₹{card.data.total}</p>
            <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-white/10">
              <div className="flex justify-between"><span>Bills Count</span><span className="text-white font-bold">{card.data.count}</span></div>
              <div className="flex justify-between"><span>CGST (2.5%)</span><span>₹{card.data.cgst}</span></div>
              <div className="flex justify-between"><span>SGST (2.5%)</span><span>₹{card.data.sgst}</span></div>
              <div className="flex justify-between"><span>Total GST</span><span className="text-amber-400 font-bold">₹{card.data.gst}</span></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
        <h3 className="font-bold text-sm text-white mb-4">Collection by Payment Method</h3>
        <div className="grid sm:grid-cols-4 gap-3">
          {reports.byPayment.map((p) => (
            <div key={p.method} className="p-4 rounded-xl bg-slate-950 border border-white/5">
              <p className="text-xs uppercase font-bold text-slate-400">{p.method}</p>
              <p className="text-xl font-extrabold text-white mt-1">₹{p.total}</p>
              <p className="text-[11px] text-slate-500">{p.count} bills</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StickyNotesModule({ notes, onRefresh }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('amber');

  const colorMap = {
    amber: 'bg-amber-500/20 border-amber-500/50 text-amber-950 dark:text-amber-100',
    emerald: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-950 dark:text-emerald-100',
    sky: 'bg-sky-500/20 border-sky-500/50 text-sky-950 dark:text-sky-100',
    rose: 'bg-rose-500/20 border-rose-500/50 text-rose-950 dark:text-rose-100'
  };

  const badgeColorMap = {
    amber: 'bg-amber-500 text-slate-950',
    emerald: 'bg-emerald-500 text-slate-950',
    sky: 'bg-sky-500 text-slate-950',
    rose: 'bg-rose-500 text-white'
  };

  async function addNote(e) {
    e.preventDefault();
    await apiFetch('/sticky-notes', {
      method: 'POST',
      body: JSON.stringify({ title, content, color, pinned: false })
    });
    setTitle(''); setContent('');
    onRefresh();
  }

  async function togglePin(note) {
    await apiFetch(`/sticky-notes/${note._id}`, {
      method: 'PUT',
      body: JSON.stringify({ pinned: !note.pinned })
    });
    onRefresh();
  }

  async function deleteNote(id) {
    await apiFetch(`/sticky-notes/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-amber-400" /> Sticky Notes & Kitchen Reminders
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Pin important kitchen prep, stock, or shift reminders.</p>
        </div>
      </div>

      <form onSubmit={addNote} className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note Title *"
          className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 focus:outline-none focus:border-amber-400"
        />
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Details or reminder message..."
          className="md:col-span-6 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 focus:outline-none focus:border-amber-400"
        />
        <div className="md:col-span-3 flex gap-2">
          <select
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10"
          >
            <option value="amber">Amber</option>
            <option value="emerald">Green</option>
            <option value="sky">Blue</option>
            <option value="rose">Rose</option>
          </select>
          <button className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold whitespace-nowrap">
            + Add Note
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-10 text-center text-slate-400 text-sm">
          No sticky notes yet. Add a note above!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-sm ${colorMap[n.color] || colorMap.amber}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    {n.pinned && (
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${badgeColorMap[n.color] || badgeColorMap.amber}`}>
                        Pinned
                      </span>
                    )}
                    <h3 className="font-extrabold text-sm text-white break-words">{n.title}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePin(n)}
                      title={n.pinned ? 'Unpin' : 'Pin Note'}
                      className={`p-1.5 rounded-lg transition ${n.pinned ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(n._id)}
                      title="Delete Note"
                      className="p-1.5 rounded-lg bg-white/10 text-rose-400 hover:bg-rose-500/20 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {n.content && <p className="text-xs text-slate-200 mt-2.5 leading-relaxed break-words">{n.content}</p>}
              </div>
              <p className="text-[10px] text-slate-400 pt-2 border-t border-white/10">By {n.author}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BusinessToolsModule({ attendance, expenses, staffList, currentUser, onRefresh }) {
  const [tab, setTab] = useState('attendance');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expType, setExpType] = useState('expense');

  async function markCheckIn() {
    await apiFetch('/attendance', {
      method: 'POST',
      body: JSON.stringify({ staffId: currentUser._id, staffName: currentUser.name, status: 'present' })
    });
    onRefresh();
  }

  async function addExpense(e) {
    e.preventDefault();
    await apiFetch('/expenses', {
      method: 'POST',
      body: JSON.stringify({ title: expTitle, amount: Number(expAmount), type: expType })
    });
    setExpTitle(''); setExpAmount('');
    onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-amber-400" /> Business Tools (Attendance, Salary & Finance)
        </h2>
        <div className="flex gap-2">
          {['attendance', 'salary', 'finance'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize ${
                tab === t ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-white/10'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white">Daily Shift Check-In</h3>
              <p className="text-xs text-slate-400">Logged in as {currentUser?.name}</p>
            </div>
            <button
              onClick={markCheckIn}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Clock className="w-4 h-4" /> Clock In Today
            </button>
          </div>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
            {attendance.length === 0 ? (
              <p className="text-slate-400">No attendance logs yet today.</p>
            ) : (
              attendance.map((a) => (
                <div key={a._id} className="flex justify-between p-3 rounded-xl bg-slate-950">
                  <span className="font-bold text-white">{a.staffName}</span>
                  <span className="text-slate-400">{a.date} • In: {a.checkIn}</span>
                  <span className="text-emerald-400 font-bold uppercase">{a.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'salary' && (
        <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 uppercase">
              <tr>
                <th className="p-4">Staff Name</th>
                <th className="p-4">Role</th>
                <th className="p-4">Monthly Salary</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {staffList.filter((s) => s.role !== 'admin').map((s) => (
                <tr key={s._id}>
                  <td className="p-4 font-bold text-white">{s.name}</td>
                  <td className="p-4 uppercase text-slate-400">{s.role}</td>
                  <td className="p-4 font-extrabold text-amber-400">₹{s.salary || 15000}</td>
                  <td className="p-4 text-emerald-400 font-semibold">Active Payroll</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'finance' && (
        <div className="space-y-4">
          <form onSubmit={addExpense} className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-4 gap-3 text-xs">
            <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Description *" className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input required type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} placeholder="Amount ₹ *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <div className="flex gap-2">
              <select value={expType} onChange={(e) => setExpType(e.target.value)} className="px-2 py-2 rounded-xl bg-slate-950 border border-white/10">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <button className="flex-1 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save</button>
            </div>
          </form>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
            {expenses.map((ex) => (
              <div key={ex._id} className="flex justify-between p-3 rounded-xl bg-slate-950">
                <span className="font-semibold text-white">{ex.title}</span>
                <span className={ex.type === 'income' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {ex.type === 'income' ? '+' : '-'}₹{ex.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const ALL_PERMISSIONS = [
  { id: 'pos', label: 'POS Billing' },
  { id: 'online_orders', label: 'Cafe Crunch Orders' },
  { id: 'bills', label: 'Bills History' },
  { id: 'menu', label: 'Menu Management' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'customers', label: 'Customers / Khata' },
  { id: 'whatsapp', label: 'WhatsApp Reminders' },
  { id: 'purchases', label: 'Purchases / ERP' },
  { id: 'reports', label: 'Reports' },
  { id: 'sticky_notes', label: 'Sticky Notes' },
  { id: 'business_tools', label: 'Attendance & Finance' }
];

export function StaffManagementModule({ staffList, onRefresh }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('staff123');
  const [role, setRole] = useState('cashier');
  const [salary, setSalary] = useState(16000);
  const [permissions, setPermissions] = useState(['pos', 'online_orders', 'bills', 'sticky_notes', 'business_tools']);

  function togglePerm(id) {
    setPermissions((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  async function createStaff(e) {
    e.preventDefault();
    await apiFetch('/staff', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role, salary: Number(salary), permissions })
    });
    setName(''); setEmail('');
    onRefresh();
  }

  async function deleteStaff(id) {
    if (!confirm('Remove staff member?')) return;
    await apiFetch(`/staff/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
        <Shield className="w-5 h-5 text-amber-400" /> Staff Management & Portal Permissions
      </h2>

      <form onSubmit={createStaff} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4 text-xs">
        <div className="grid sm:grid-cols-5 gap-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff Name *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Login Email *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          <input required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
            <option value="cashier">Cashier</option>
            <option value="staff">Staff / Chef</option>
            <option value="manager">Manager</option>
          </select>
          <input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="Salary ₹" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
        </div>
        <div>
          <p className="font-bold text-slate-300 mb-2">Staff Portal Module Permissions:</p>
          <div className="flex flex-wrap gap-3">
            {ALL_PERMISSIONS.map((perm) => (
              <label key={perm.id} className="inline-flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.includes(perm.id)}
                  onChange={() => togglePerm(perm.id)}
                />
                {perm.label}
              </label>
            ))}
          </div>
        </div>
        <button className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Create Staff Account
        </button>
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        {staffList.map((s) => (
          <div key={s._id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex justify-between items-start gap-4">
            <div>
              <h3 className="font-bold text-white">{s.name}</h3>
              <p className="text-xs text-slate-400">{s.email} • <span className="uppercase text-amber-400 font-bold">{s.role}</span></p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {(s.permissions || []).map((p) => (
                  <span key={p} className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] text-slate-300">{p}</span>
                ))}
              </div>
            </div>
            {s.role !== 'admin' && (
              <button onClick={() => deleteStaff(s._id)} className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function SettingsModule({ settings, onRefresh }) {
  const [form, setForm] = useState({
    openingTime: '10:00',
    closingTime: '23:30',
    openDays: ALL_DAYS,
    shopStatusOverride: 'auto',
    ...(settings || {})
  });
  const [saved, setSaved] = useState(false);

  function toggleDay(day) {
    const curr = form.openDays || ALL_DAYS;
    const next = curr.includes(day) ? curr.filter((d) => d !== day) : [...curr, day];
    setForm({ ...form, openDays: next });
  }

  async function saveSettings(e) {
    e.preventDefault();
    await apiFetch('/settings', { method: 'PUT', body: JSON.stringify(form) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onRefresh();
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
        <SettingsIcon className="w-5 h-5 text-amber-400" /> Cafe Crunch & Printer Settings
      </h2>
      <form onSubmit={saveSettings} className="bg-slate-900 border border-white/10 rounded-2xl p-6 space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-400 mb-1">Cafe Name</label>
            <input value={form.cafeName || ''} onChange={(e) => setForm({ ...form, cafeName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Phone</label>
            <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">Address</label>
            <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">GSTIN</label>
            <input value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">UPI ID</label>
            <input value={form.upiId || ''} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Default Thermal Printer Width</label>
            <select value={form.printerWidth || '80mm'} onChange={(e) => setForm({ ...form, printerWidth: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
              <option value="58mm">58mm Thermal</option>
              <option value="80mm">80mm Thermal</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Default GST %</label>
            <input type="number" value={form.defaultGstRate || 5} onChange={(e) => setForm({ ...form, defaultGstRate: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">Receipt Footer Message</label>
            <input value={form.receiptFooter || ''} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Opening Time</label>
            <input type="time" value={form.openingTime || '10:00'} onChange={(e) => setForm({ ...form, openingTime: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Closing Time</label>
            <input type="time" value={form.closingTime || '23:30'} onChange={(e) => setForm({ ...form, closingTime: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1.5">Weekly Open Days (e.g., toggle Monday open/closed)</label>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((day) => {
                const isOpenDay = (form.openDays || ALL_DAYS).includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-xl font-bold border ${
                      isOpenDay
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300 line-through'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">Shop Live Status Mode</label>
            <select
              value={form.shopStatusOverride || 'auto'}
              onChange={(e) => setForm({ ...form, shopStatusOverride: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10"
            >
              <option value="auto">Auto (Follow Opening/Closing Time & Open Days)</option>
              <option value="open">Force Open Now</option>
              <option value="closed">Force Closed Now</option>
            </select>
          </div>
        </div>
        <button className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold inline-flex items-center gap-2">
          {saved ? <><CheckCircle2 className="w-4 h-4" /> Saved!</> : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
