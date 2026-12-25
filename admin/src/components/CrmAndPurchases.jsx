import React, { useState } from 'react';
import { Users, MessageCircle, Truck, Plus, IndianRupee, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api';

export function CustomersCRM({ customers, onRefresh }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [khataBalance, setKhataBalance] = useState(0);
  const [notes, setNotes] = useState('');

  async function addCustomer(e) {
    e.preventDefault();
    await apiFetch('/customers', {
      method: 'POST',
      body: JSON.stringify({ name, phone, khataBalance: Number(khataBalance), notes })
    });
    setName(''); setPhone(''); setKhataBalance(0); setNotes('');
    onRefresh();
  }

  async function settleKhata(cust) {
    const amt = prompt(`Enter amount received from ${cust.name} (Due: ₹${cust.khataBalance})`, cust.khataBalance);
    if (!amt || Number(amt) <= 0) return;
    await apiFetch(`/customers/${cust._id}/khata-pay`, {
      method: 'POST',
      body: JSON.stringify({ amount: Number(amt), paymentMethod: 'upi' })
    });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
        <Users className="w-5 h-5 text-amber-400" /> Customers / CRM & Khata Tracking
      </h2>

      <form onSubmit={addCustomer} className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-5 gap-3 text-xs">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer Name *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
        <input type="number" value={khataBalance} onChange={(e) => setKhataBalance(e.target.value)} placeholder="Opening Khata Due" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
        <button className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold inline-flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Add Customer
        </button>
      </form>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {customers.map((c) => (
          <div key={c._id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-white">{c.name}</h3>
                <p className="text-xs text-slate-400">📞 {c.phone} • {c.visits} visits</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                c.khataBalance > 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                Due: ₹{c.khataBalance || 0}
              </span>
            </div>
            <p className="text-xs text-slate-400">Total Spent: ₹{c.totalSpent || 0} {c.notes ? `• ${c.notes}` : ''}</p>
            {c.khataBalance > 0 && (
              <button
                onClick={() => settleKhata(c)}
                className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1"
              >
                <IndianRupee className="w-3.5 h-3.5" /> Record Khata Payment
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WhatsAppReminders({ customers, settings }) {
  const dueCustomers = customers.filter((c) => (c.khataBalance || 0) > 0);

  function sendReminder(c) {
    const msg = `Hello ${c.name}, gentle reminder from *${settings?.cafeName || 'Cafe Crunch'}* regarding your pending Khata balance of *₹${c.khataBalance}*. You can pay via UPI (${settings?.upiId || 'cafecrunch@upi'}). Thank you!`;
    const phone = (c.phone || '').replace(/\D/g, '');
    window.open(`https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-emerald-400" /> WhatsApp Payment Reminders
        </h2>
        <p className="text-xs text-slate-400">Send instant one-click WhatsApp Khata & credit payment reminders.</p>
      </div>

      {dueCustomers.length === 0 ? (
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-10 text-center text-slate-400 text-sm">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" /> All customer Khata balances are settled!
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {dueCustomers.map((c) => (
            <div key={c._id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white">{c.name}</h3>
                <p className="text-xs text-slate-400">📞 {c.phone}</p>
                <p className="text-sm font-extrabold text-rose-400 mt-1">Pending Due: ₹{c.khataBalance}</p>
              </div>
              <button
                onClick={() => sendReminder(c)}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Send Reminder
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PurchasesERP({ suppliers, purchases, products, onRefresh }) {
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCategory, setSupCategory] = useState('Ingredients');

  const [invoiceNumber, setInvoiceNumber] = useState(`PUR-${Date.now().toString().slice(-4)}`);
  const [supplierName, setSupplierName] = useState(suppliers[0]?.name || '');
  const [productId, setProductId] = useState(products[0]?._id || '');
  const [qty, setQty] = useState(20);
  const [unitCost, setUnitCost] = useState(50);

  async function addSupplier(e) {
    e.preventDefault();
    await apiFetch('/suppliers', {
      method: 'POST',
      body: JSON.stringify({ name: supName, phone: supPhone, category: supCategory })
    });
    setSupName(''); setSupPhone('');
    onRefresh();
  }

  async function addPurchase(e) {
    e.preventDefault();
    const prod = products.find((p) => p._id === productId);
    const total = Number(qty) * Number(unitCost);
    await apiFetch('/purchases', {
      method: 'POST',
      body: JSON.stringify({
        invoiceNumber,
        supplierName: supplierName || suppliers[0]?.name || 'Direct Vendor',
        items: [{ productId, name: prod?.name || 'Stock Item', qty: Number(qty), unitCost: Number(unitCost), total }],
        totalAmount: total,
        paymentStatus: 'paid'
      })
    });
    setInvoiceNumber(`PUR-${Date.now().toString().slice(-4)}`);
    onRefresh();
    alert('Stock inward recorded & inventory updated!');
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
        <Truck className="w-5 h-5 text-amber-400" /> Purchases / ERP & Suppliers
      </h2>

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={addPurchase} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-bold text-sm text-white">Record Stock Inward (Auto-updates Inventory)</h3>
          <div className="grid grid-cols-2 gap-3">
            <input required value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="Invoice #" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <select value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
              {suppliers.map((s) => <option key={s._id} value={s.name}>{s.name}</option>)}
            </select>
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
              {products.map((p) => <option key={p._id} value={p._id}>{p.name} (Current: {p.stock})</option>)}
            </select>
            <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty Added" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="Unit Cost (₹)" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <button className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold">
            Save Stock Inward (₹{Number(qty) * Number(unitCost)})
          </button>
        </form>

        <form onSubmit={addSupplier} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-bold text-sm text-white">Add New Supplier</h3>
          <input required value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Supplier Name *" className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          <div className="grid grid-cols-2 gap-3">
            <input required value={supPhone} onChange={(e) => setSupPhone(e.target.value)} placeholder="Phone *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input value={supCategory} onChange={(e) => setSupCategory(e.target.value)} placeholder="Category" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
          </div>
          <button className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold">
            + Add Supplier
          </button>
        </form>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
        <h3 className="font-bold text-sm text-white mb-3">Recent Stock Inward Purchases</h3>
        <div className="space-y-2 text-xs">
          {purchases.length === 0 ? (
            <p className="text-slate-400">No purchase entries recorded yet.</p>
          ) : (
            purchases.map((p) => (
              <div key={p._id} className="flex justify-between items-center p-3 rounded-xl bg-slate-950 border border-white/5">
                <div>
                  <span className="font-mono font-bold text-amber-400">{p.invoiceNumber}</span> • {p.supplierName}
                  <p className="text-slate-400 mt-0.5">{p.items?.map((i) => `${i.name} (+${i.qty})`).join(', ')}</p>
                </div>
                <span className="font-extrabold text-white">₹{p.totalAmount}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
