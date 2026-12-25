import React, { useEffect, useState } from 'react';
import {
  X, Trash2, Plus, Minus, ShoppingBag, CheckCircle2, ArrowRight,
  Sparkles, MapPin, Banknote, UserCheck, Edit3
} from 'lucide-react';
import {
  placeOnlineOrder,
  customerPhoneLogin,
  updateCustomerAddress
} from '../api';

export default function CartDrawer({
  open,
  onClose,
  cart,
  updateQty,
  removeItem,
  clearCart,
  onOrderSuccess,
  onOpenTrack,
  customer,
  onCustomerChange
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [editingAddress, setEditingAddress] = useState(true);
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (customer) {
      setName(customer.name || '');
      setPhone(customer.phone || '');
      setAddress(customer.address || '');
      setLandmark(customer.landmark || '');
      setPincode(customer.pincode || '');
      setEditingAddress(!customer.address);
    }
  }, [customer]);

  if (!open) return null;

  const subtotal = cart.reduce((s, item) => s + item.price * item.qty, 0);
  const gstAmount = Number((subtotal * 0.05).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));

  async function handleCheckout(e) {
    e.preventDefault();
    setError('');
    if (cart.length === 0) return;
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError('Please enter your Name, Phone Number, and Delivery Address.');
      return;
    }

    setSubmitting(true);
    try {
      let activeCustomer = customer;
      if (!activeCustomer) {
        const res = await customerPhoneLogin({ name, phone });
        localStorage.setItem('cc_customer_token', res.token);
        activeCustomer = res.customer;
      }

      if (editingAddress || !activeCustomer.address) {
        const token = localStorage.getItem('cc_customer_token');
        if (token) {
          const updated = await updateCustomerAddress({ address, landmark, pincode });
          activeCustomer = updated;
        }
      }
      onCustomerChange(activeCustomer);

      const fullAddress = [address, landmark, pincode].filter(Boolean).join(', ');
      const order = await placeOnlineOrder({
        customerId: activeCustomer._id,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        orderType: 'delivery',
        address: fullAddress,
        paymentMethod: 'cod',
        notes,
        items: cart.map((c) => ({
          productId: c._id,
          name: c.name,
          price: c.price,
          qty: c.qty,
          gstRate: c.gstRate || 5
        }))
      });
      setPlacedOrder(order);
      clearCart();
      if (onOrderSuccess) onOrderSuccess(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setPlacedOrder(null);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#0E121B] border-l border-white/10 h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Your Crunch Bag</h3>
              <p className="text-xs text-slate-400">{cart.reduce((s, i) => s + i.qty, 0)} items selected</p>
            </div>
          </div>
          <button onClick={handleResetAndClose} className="p-2 rounded-xl hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {placedOrder ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-2xl font-extrabold text-white">Order Confirmed!</h4>
              <p className="text-sm text-slate-300">
                Your Cash on Delivery order has been sent to the Cafe Crunch kitchen.
              </p>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order ID</span>
                  <span className="font-mono font-bold text-amber-400">{placedOrder.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment</span>
                  <span className="uppercase font-bold text-emerald-400">Cash on Delivery (COD)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Delivery To</span>
                  <span className="text-xs text-slate-200 text-right max-w-[200px]">{placedOrder.address}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10">
                  <span className="text-slate-400">Payable on Delivery</span>
                  <span className="font-bold text-white">₹{placedOrder.grandTotal}</span>
                </div>
              </div>
              <div className="flex gap-2">
                {onOpenTrack && (
                  <button
                    onClick={() => {
                      handleResetAndClose();
                      onOpenTrack(placedOrder);
                    }}
                    className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition"
                  >
                    Track Order Live
                  </button>
                )}
                <button
                  onClick={handleResetAndClose}
                  className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition"
                >
                  Done
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-3">
              <Sparkles className="w-10 h-10 mx-auto text-amber-400/60" />
              <p className="font-medium text-slate-300">Your bag is empty</p>
              <p className="text-xs">Add crispy burgers, wood-fired pizzas, or artisan brews to get started.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10"
                  >
                    <img src={item.image} alt={item.name} className="w-14 h-14 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-white truncate">{item.name}</h4>
                      <p className="text-xs text-amber-400 font-bold mt-0.5">₹{item.price}</p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-black/40 rounded-xl p-1 border border-white/10">
                      <button onClick={() => updateQty(item._id, item.qty - 1)} className="p-1 hover:text-amber-400">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{item.qty}</span>
                      <button onClick={() => updateQty(item._id, item.qty + 1)} className="p-1 hover:text-amber-400">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item._id)} className="p-1.5 text-slate-500 hover:text-rose-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4 pt-2 border-t border-white/10">
                {customer && (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs text-emerald-300 font-semibold">
                      Signed in as {customer.name} ({customer.phone})
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name *"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number *"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* Delivery Address */}
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {customer?.address && !editingAddress ? 'Saved Delivery Address ✓' : 'Delivery Address'}
                    </span>
                    {customer?.address && (
                      <button
                        type="button"
                        onClick={() => setEditingAddress((v) => !v)}
                        className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" /> {editingAddress ? 'Done' : 'Change'}
                      </button>
                    )}
                  </div>

                  {!editingAddress && address ? (
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {[address, landmark, pincode].filter(Boolean).join(', ')}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <input
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Full Delivery Address (House/Flat, Street) *"
                        className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Landmark"
                          className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                        />
                        <input
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          placeholder="Pincode"
                          className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cooking or delivery instructions (optional)"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
                />

                {/* Payment Option: Cash on Delivery Only */}
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-5 h-5 text-amber-400" />
                    <div>
                      <p className="text-xs font-extrabold text-white">Cash on Delivery (COD)</p>
                      <p className="text-[11px] text-slate-400">Pay cash when your order arrives</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                    SELECTED
                  </span>
                </div>

                {error && <p className="text-xs text-rose-400">{error}</p>}
              </form>
            </>
          )}
        </div>

        {cart.length > 0 && !placedOrder && (
          <div className="p-6 border-t border-white/10 bg-[#0B0E16] space-y-3">
            <div className="space-y-1 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span>₹{gstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-white pt-1.5">
                <span>Grand Total (COD)</span>
                <span className="text-amber-400">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50"
            >
              {submitting ? 'Placing Order...' : 'Place COD Order'} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
