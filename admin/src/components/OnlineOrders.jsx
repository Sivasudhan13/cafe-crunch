import React from 'react';
import { Globe, CheckCircle2, ChefHat, Clock, Receipt, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api';

export default function OnlineOrders({ orders, onRefresh, onBillCreated }) {
  async function updateStatus(id, status) {
    await apiFetch(`/online-orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    onRefresh();
  }

  async function convertToBill(id) {
    const res = await apiFetch(`/online-orders/${id}/convert-bill`, { method: 'POST' });
    onRefresh();
    if (onBillCreated && res.bill) onBillCreated(res.bill);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" /> Cafe Crunch — Live Website Orders
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Dedicated section for orders placed by customers on the Cafe Crunch landing page.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Orders
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-slate-900 border border-white/10 rounded-3xl p-12 text-center text-slate-400 text-sm">
          No online orders yet. Orders placed on the Cafe Crunch website will appear here in real time.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono font-extrabold text-amber-400 text-sm">{order.orderNumber}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold uppercase">
                    {order.status}
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-0.5 mb-3">
                  <p className="font-bold text-sm text-white">{order.customerName}</p>
                  <p className="text-slate-400">📞 {order.customerPhone} • <span className="uppercase">{order.orderType}</span> {order.tableNumber}</p>
                  {order.address && <p className="text-slate-400">📍 {order.address}</p>}
                  {order.notes && <p className="text-amber-300 italic">Note: {order.notes}</p>}
                </div>

                <div className="border-t border-white/10 pt-2.5 space-y-1 text-xs">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{item.name} × {item.qty}</span>
                      <span className="font-semibold">₹{item.total}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-extrabold text-sm text-white pt-2 border-t border-white/10">
                    <span>Total ({order.paymentMethod?.toUpperCase()})</span>
                    <span className="text-amber-400">₹{order.grandTotal}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                {order.status === 'pending' && (
                  <button
                    onClick={() => updateStatus(order._id, 'accepted')}
                    className="flex-1 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                )}
                {['accepted', 'pending'].includes(order.status) && (
                  <button
                    onClick={() => updateStatus(order._id, 'preparing')}
                    className="flex-1 py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <ChefHat className="w-3.5 h-3.5" /> Preparing
                  </button>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => updateStatus(order._id, 'ready')}
                    className="flex-1 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Clock className="w-3.5 h-3.5" /> Mark Ready
                  </button>
                )}
                {order.status !== 'completed' && order.status !== 'cancelled' && (
                  <button
                    onClick={() => convertToBill(order._id)}
                    className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5" /> Convert to POS Bill & Print
                  </button>
                )}
                {order.billId && (
                  <span className="w-full text-center text-[11px] text-emerald-400 font-semibold">
                    ✓ Billed as {order.billId}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
