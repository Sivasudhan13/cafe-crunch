import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Barcode, PauseCircle, PlayCircle, WifiOff, RefreshCw, Trash2,
  Plus, Minus, Printer, ChefHat, CreditCard, Banknote, Smartphone, BookOpen, LayoutGrid
} from 'lucide-react';
import { apiFetch } from '../api';
import ReceiptModal from './ReceiptModal';

const OFFLINE_KEY = 'cc_offline_bills_queue';

export default function POSBilling({ products, categories, customers, settings, onDataChanged }) {
  const [billType, setBillType] = useState('counter'); // 'counter' | 'table'
  const [tableNumber, setTableNumber] = useState('T-01');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  const [cart, setCart] = useState([]);
  const [discountType, setDiscountType] = useState('flat'); // 'flat' | 'percent'
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');

  const [heldBills, setHeldBills] = useState([]);
  const [showHeld, setShowHeld] = useState(false);
  const [resumingBillId, setResumingBillId] = useState(null);

  const [offlineMode, setOfflineMode] = useState(!navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [receiptBill, setReceiptBill] = useState(null);
  const [receiptMode, setReceiptMode] = useState('thermal');
  const [saving, setSaving] = useState(false);
  const [mobilePosTab, setMobilePosTab] = useState('catalog'); // 'catalog' | 'bill'
  const [gridCols, setGridCols] = useState(() => Number(localStorage.getItem('cc_pos_grid_cols')) || 3);

  function changeGridCols(cols) {
    setGridCols(cols);
    localStorage.setItem('cc_pos_grid_cols', String(cols));
  }

  useEffect(() => {
    loadHeldBills();
    const goOnline = () => {
      setOfflineMode(false);
      syncOfflineBills();
    };
    const goOffline = () => setOfflineMode(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  async function loadHeldBills() {
    try {
      const bills = await apiFetch('/bills');
      setHeldBills(bills.filter((b) => b.status === 'held'));
    } catch {
      // ignore in offline
    }
  }

  async function syncOfflineBills() {
    const queue = JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
    if (queue.length === 0) return;
    try {
      await apiFetch('/bills/sync', {
        method: 'POST',
        body: JSON.stringify({ bills: queue })
      });
      localStorage.removeItem(OFFLINE_KEY);
      setOfflineQueue([]);
      if (onDataChanged) onDataChanged();
      alert(`Synced ${queue.length} offline bill(s) to server!`);
    } catch (err) {
      console.error('Sync failed', err);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return p.name.toLowerCase().includes(q) || (p.barcode || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, activeCategory, search]);

  function addItem(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product._id ? { ...i, qty: i.qty + 1, total: (i.qty + 1) * i.price } : i
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          price: Number(product.price),
          qty: 1,
          gstRate: Number(product.gstRate ?? 5),
          total: Number(product.price)
        }
      ];
    });
  }

  function handleBarcodeScan(e) {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const match = products.find(
      (p) => (p.barcode || '').toLowerCase() === barcodeInput.trim().toLowerCase()
    );
    if (match) {
      addItem(match);
      setBarcodeInput('');
    } else {
      alert(`No product found for barcode: ${barcodeInput}`);
    }
  }

  function updateQty(productId, qty) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, qty, total: qty * i.price } : i))
      );
    }
  }

  function handleSelectCustomer(id) {
    setSelectedCustomerId(id);
    const cust = customers.find((c) => c._id === id);
    if (cust) {
      setCustomerName(cust.name);
      setCustomerPhone(cust.phone);
    } else {
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
    }
  }

  const subtotal = cart.reduce((s, i) => s + i.total, 0);
  const discountAmount =
    discountType === 'percent'
      ? Number(((subtotal * Number(discountValue || 0)) / 100).toFixed(2))
      : Math.min(subtotal, Number(discountValue || 0));
  const taxable = Math.max(0, subtotal - discountAmount);
  const gstAmount = Number((taxable * ((settings?.defaultGstRate || 5) / 100)).toFixed(2));
  const grandTotal = Number((taxable + gstAmount).toFixed(2));

  function buildPayload(status = 'completed') {
    return {
      billNumber: `CC-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`,
      type: billType,
      tableNumber: billType === 'table' ? tableNumber : '',
      customerId: selectedCustomerId,
      customerName: customerName || 'Walk-in Customer',
      customerPhone,
      items: cart,
      subtotal,
      discountType,
      discountValue: Number(discountValue || 0),
      discountAmount,
      gstAmount,
      grandTotal,
      paymentMethod,
      paymentStatus: paymentMethod === 'khata' ? 'due' : 'paid',
      status,
      kotPrinted: true,
      notes,
      createdAt: new Date().toISOString()
    };
  }

  async function saveBill(status = 'completed', openMode = 'thermal') {
    if (cart.length === 0) return;
    setSaving(true);
    const payload = buildPayload(status);

    if (offlineMode) {
      const nextQueue = [...offlineQueue, payload];
      localStorage.setItem(OFFLINE_KEY, JSON.stringify(nextQueue));
      setOfflineQueue(nextQueue);
      setCart([]);
      setDiscountValue(0);
      setReceiptMode(openMode);
      setReceiptBill(payload);
      setSaving(false);
      return;
    }

    try {
      let saved;
      if (resumingBillId) {
        saved = await apiFetch(`/bills/${resumingBillId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setResumingBillId(null);
      } else {
        saved = await apiFetch('/bills', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setCart([]);
      setDiscountValue(0);
      setNotes('');
      await loadHeldBills();
      if (onDataChanged) onDataChanged();
      if (status === 'completed') {
        setReceiptMode(openMode);
        setReceiptBill(saved);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  function resumeHeldBill(bill) {
    setCart(bill.items || []);
    setBillType(bill.type || 'counter');
    setTableNumber(bill.tableNumber || 'T-01');
    setCustomerName(bill.customerName || 'Walk-in Customer');
    setCustomerPhone(bill.customerPhone || '');
    setDiscountType(bill.discountType || 'flat');
    setDiscountValue(bill.discountValue || 0);
    setResumingBillId(bill._id);
    setShowHeld(false);
  }

  function printCurrentKOT() {
    if (cart.length === 0) return;
    setReceiptMode('kot');
    setReceiptBill(buildPayload('held'));
  }

  const totalBillItems = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="space-y-4 lg:space-y-0 pb-16 lg:pb-0">
      {/* Mobile POS View Switcher (Catalog vs Active Bill) */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-900 border border-white/10 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePosTab('catalog')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
            mobilePosTab === 'catalog' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          Menu Catalog ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePosTab('bill')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
            mobilePosTab === 'bill' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          Active Bill ({totalBillItems}) • ₹{grandTotal.toFixed(0)}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full w-full min-w-0">
        {/* Left: Catalog & Barcode */}
        <div className={`lg:col-span-7 xl:col-span-8 flex-col gap-4 min-w-0 w-full ${mobilePosTab === 'catalog' ? 'flex' : 'hidden lg:flex'}`}>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 bg-slate-900 border border-white/10 p-3 rounded-2xl">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items by name..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <form onSubmit={handleBarcodeScan} className="relative flex items-center gap-2 w-full sm:w-auto">
              <Barcode className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Barcode (CC1001)"
                className="pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm flex-1 sm:w-40 focus:outline-none focus:border-amber-400"
              />
              <button className="px-3 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 shrink-0">
                Scan
              </button>
            </form>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setOfflineMode((o) => !o)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                  offlineMode
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" /> {offlineMode ? 'Offline' : 'Online'}
              </button>

              {offlineQueue.length > 0 && !offlineMode && (
                <button
                  onClick={syncOfflineBills}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-extrabold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync ({offlineQueue.length})
                </button>
              )}
            </div>
          </div>

        {/* Category Tabs + Grid Columns Switcher (2 / 4 / 6) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full min-w-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full min-w-0 flex-1">
            <button
              onClick={() => setActiveCategory('All')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                activeCategory === 'All' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-white/10'
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c._id}
                onClick={() => setActiveCategory(c.name)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                  activeCategory === c.name
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-white/10'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-white/10 px-2.5 py-1.5 rounded-xl text-xs shrink-0">
            <LayoutGrid className="w-3.5 h-3.5 text-amber-400 mr-1" />
            <span className="text-[11px] text-slate-400 font-semibold mr-1">Grid:</span>
            {[2, 4, 6].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => changeGridCols(col)}
                className={`px-2.5 py-1 rounded-lg font-extrabold text-xs transition ${
                  gridCols === col
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 text-slate-300 hover:bg-white/10'
                }`}
              >
                {col}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid (Fits mobile viewport width cleanly, crystal-clear images + details) */}
        <div
          className={`grid gap-3 w-full min-w-0 lg:overflow-y-auto lg:max-h-[68vh] lg:pr-1 ${
            gridCols === 2
              ? 'grid-cols-2'
              : gridCols === 4
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
              : gridCols === 6
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
              : 'grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {filteredProducts.map((p) => {
            const qtyInCart = cart.find((c) => c.productId === p._id)?.qty || 0;
            const isLow = (p.stock || 0) <= (p.lowStockThreshold || 10);
            return (
              <button
                key={p._id}
                type="button"
                onClick={() => addItem(p)}
                disabled={!p.available}
                className="w-full min-w-0 text-left bg-slate-900 border border-white/15 hover:border-amber-400 rounded-2xl overflow-hidden transition group disabled:opacity-40 shadow-sm hover:shadow-lg flex flex-col items-stretch justify-between"
              >
                <div className="w-full aspect-[4/3] relative overflow-hidden bg-slate-950 shrink-0">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-full h-full object-cover block group-hover:scale-105 transition duration-300"
                  />
                  {qtyInCart > 0 && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold text-xs shadow">
                      ×{qtyInCart}
                    </span>
                  )}
                </div>
                <div className="w-full min-w-0 p-2.5 sm:p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1 min-w-0">
                      <span className={`text-[10px] font-bold shrink-0 ${p.isVeg ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {p.isVeg ? '● VEG' : '▲ NON-VEG'}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">{p.category}</span>
                    </div>
                    <p className="font-extrabold text-xs sm:text-sm text-white line-clamp-2 leading-snug break-words">
                      {p.name}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-white/10 gap-1">
                    <span className="font-extrabold text-amber-400 text-xs sm:text-sm">₹{p.price}</span>
                    <span className={`text-[10px] font-bold shrink-0 ${isLow ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {p.stock} left
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Active Bill Panel */}
      <div className={`lg:col-span-5 xl:col-span-4 bg-slate-900 border border-white/10 rounded-3xl p-4 flex-col justify-between ${mobilePosTab === 'bill' ? 'flex' : 'hidden lg:flex'}`}>
        <div className="space-y-3">
          {/* Table / Counter + Held Bills */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setBillType('counter')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  billType === 'counter' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                Counter
              </button>
              <button
                onClick={() => setBillType('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  billType === 'table' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                Table
              </button>
            </div>

            {billType === 'table' && (
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-xs font-bold"
              >
                {Array.from({ length: settings?.tablesCount || 12 }).map((_, i) => {
                  const t = `T-${String(i + 1).padStart(2, '0')}`;
                  return <option key={t} value={t}>{t}</option>;
                })}
              </select>
            )}

            <button
              onClick={() => setShowHeld((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-bold"
            >
              <PlayCircle className="w-3.5 h-3.5" /> Held ({heldBills.length})
            </button>
          </div>

          {showHeld && (
            <div className="bg-slate-950 border border-white/10 rounded-2xl p-3 space-y-2 max-h-40 overflow-y-auto">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Resume Held Bill</p>
              {heldBills.length === 0 ? (
                <p className="text-xs text-slate-500">No held bills.</p>
              ) : (
                heldBills.map((hb) => (
                  <div key={hb._id} className="flex items-center justify-between text-xs bg-white/5 p-2 rounded-xl">
                    <span>{hb.billNumber} • {hb.customerName} (₹{hb.grandTotal})</span>
                    <button
                      onClick={() => resumeHeldBill(hb)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold"
                    >
                      Resume
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Customer Selector */}
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedCustomerId}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>
              ))}
            </select>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone (WhatsApp)"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs"
            />
          </div>

          {/* Cart Items */}
          <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1 border-y border-white/10 py-2">
            {cart.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-8">Tap items on the left to build a bill</p>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-2 text-xs bg-slate-950/60 p-2 rounded-xl">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{item.name}</p>
                    <p className="text-slate-400">₹{item.price} × {item.qty}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => updateQty(item.productId, item.qty - 1)} className="p-1 bg-white/5 rounded">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-bold">{item.qty}</span>
                    <button onClick={() => updateQty(item.productId, item.qty + 1)} className="p-1 bg-white/5 rounded">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="font-bold w-14 text-right">₹{item.total.toFixed(0)}</span>
                  <button onClick={() => updateQty(item.productId, 0)} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Totals, Discount, Payment & Actions */}
        <div className="space-y-3 pt-3">
          <div className="flex items-center gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-xs"
            >
              <option value="flat">Flat ₹</option>
              <option value="percent">Disc %</option>
            </select>
            <input
              type="number"
              min="0"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="Discount"
              className="w-24 px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-xs"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="KOT note..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-xs"
            />
          </div>

          <div className="space-y-1 text-xs text-slate-400 bg-slate-950 p-3 rounded-2xl border border-white/10">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>-₹{discountAmount.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>GST ({settings?.defaultGstRate || 5}%)</span><span>₹{gstAmount.toFixed(2)}</span></div>
            <div className="flex justify-between text-base font-extrabold text-white pt-1 border-t border-white/10">
              <span>Grand Total</span>
              <span className="text-amber-400">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'cash', label: 'Cash', icon: Banknote },
              { id: 'upi', label: 'UPI', icon: Smartphone },
              { id: 'card', label: 'Card', icon: CreditCard },
              { id: 'khata', label: 'Khata', icon: BookOpen }
            ].map((pm) => {
              const Icon = pm.icon;
              return (
                <button
                  key={pm.id}
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`py-2 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 border ${
                    paymentMethod === pm.id
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-950 text-slate-300 border-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {pm.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={printCurrentKOT}
              disabled={cart.length === 0}
              className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <ChefHat className="w-3.5 h-3.5" /> KOT
            </button>
            <button
              onClick={() => saveBill('held')}
              disabled={cart.length === 0 || saving}
              className="py-2.5 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <PauseCircle className="w-3.5 h-3.5" /> Hold
            </button>
            <button
              onClick={() => saveBill('completed', 'thermal')}
              disabled={cart.length === 0 || saving}
              className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" /> Bill & Print
            </button>
          </div>
        </div>
      </div>

      </div>

      {/* Mobile Sticky Bottom Bar to Jump to Bill */}
      {mobilePosTab === 'catalog' && totalBillItems > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePosTab('bill')}
            className="w-full py-3.5 px-5 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm flex items-center justify-between shadow-2xl"
          >
            <span>{totalBillItems} item(s) in Bill</span>
            <span>View & Print Bill (₹{grandTotal.toFixed(0)}) →</span>
          </button>
        </div>
      )}

      <ReceiptModal
        bill={receiptBill}
        settings={settings}
        mode={receiptMode}
        onClose={() => setReceiptBill(null)}
      />
    </div>
  );
}
