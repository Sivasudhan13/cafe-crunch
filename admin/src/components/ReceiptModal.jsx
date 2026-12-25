import React, { useState } from 'react';
import { X, Printer, MessageCircle, Link2, FileText, Check, ChefHat, Star } from 'lucide-react';

export default function ReceiptModal({ bill, settings, mode: initialMode = 'thermal', onClose }) {
  const [mode, setMode] = useState(initialMode); // 'thermal' | 'kot' | 'pdf'
  const [paperWidth, setPaperWidth] = useState(settings?.printerWidth || '80mm');
  const [copied, setCopied] = useState(false);
  const [copiedReview, setCopiedReview] = useState(false);

  if (!bill) return null;

  const frontendBase = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173';
  const digitalUrl = `${frontendBase}/?invoice=${encodeURIComponent(bill.billNumber)}`;
  const reviewUrl = `${frontendBase}/?review=${encodeURIComponent(bill.billNumber)}`;

  function copyDigitalLink() {
    navigator.clipboard.writeText(digitalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function copyReviewLink() {
    navigator.clipboard.writeText(reviewUrl);
    setCopiedReview(true);
    setTimeout(() => setCopiedReview(false), 2000);
  }

  function shareWhatsApp() {
    const itemsText = (bill.items || [])
      .map((i) => `• ${i.name} x${i.qty} = ₹${Number(i.total).toFixed(2)}`)
      .join('\n');
    const msg = `*${settings?.cafeName || 'Cafe Crunch'}* - Bill *${bill.billNumber}*\nCustomer: ${bill.customerName}\n${itemsText}\n*Grand Total: ₹${Number(bill.grandTotal).toFixed(2)}*\nDigital Invoice: ${digitalUrl}\nRate & Review Us: ${reviewUrl}`;
    const phone = (bill.customerPhone || '').replace(/\D/g, '');
    const waUrl = phone
      ? `https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-slate-900 border border-white/15 rounded-3xl overflow-hidden shadow-2xl">
        {/* Top Controls (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-slate-950">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMode('thermal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${mode === 'thermal' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'}`}
            >
              Thermal Receipt
            </button>
            <button
              onClick={() => setMode('kot')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${mode === 'kot' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'}`}
            >
              <ChefHat className="w-3.5 h-3.5" /> KOT
            </button>
            <button
              onClick={() => setMode('pdf')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${mode === 'pdf' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'}`}
            >
              <FileText className="w-3.5 h-3.5" /> PDF Invoice
            </button>
            {mode === 'thermal' && (
              <select
                value={paperWidth}
                onChange={(e) => setPaperWidth(e.target.value)}
                className="ml-2 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs"
              >
                <option value="58mm">58mm</option>
                <option value="80mm">80mm</option>
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={shareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold hover:bg-emerald-500/30"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </button>
            <button
              onClick={copyDigitalLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-bold hover:bg-sky-500/30"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {copied ? 'Copied Link' : 'Digital Link'}
            </button>
            <button
              onClick={copyReviewLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold hover:bg-amber-500/30"
            >
              {copiedReview ? <Check className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5" />}
              {copiedReview ? 'Copied Review!' : 'Review Link'}
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold hover:bg-amber-400"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-6 flex justify-center bg-slate-800/40 max-h-[75vh] overflow-y-auto">
          {mode === 'kot' ? (
            <div className="bg-white text-black p-5 rounded-xl w-[300px] font-mono text-xs shadow">
              <div className="text-center border-b border-dashed border-black pb-2 mb-3">
                <p className="font-bold text-base">KITCHEN ORDER TICKET</p>
                <p>{settings?.cafeName || 'Cafe Crunch'}</p>
                <p className="mt-1">Bill: {bill.billNumber}</p>
                <p>Type: {bill.type?.toUpperCase()} {bill.tableNumber ? `(${bill.tableNumber})` : ''}</p>
                <p>{new Date(bill.createdAt || Date.now()).toLocaleTimeString('en-IN')}</p>
              </div>
              <div className="space-y-2 border-b border-dashed border-black pb-3 mb-2">
                {bill.items.map((item, i) => (
                  <div key={i} className="flex justify-between font-bold text-sm">
                    <span>{item.name}</span>
                    <span>x{item.qty}</span>
                  </div>
                ))}
              </div>
              {bill.notes && <p className="text-xs italic">Note: {bill.notes}</p>}
            </div>
          ) : mode === 'thermal' ? (
            <div
              style={{ width: paperWidth === '58mm' ? '230px' : '310px' }}
              className="bg-white text-black p-4 rounded-xl font-mono text-[11px] shadow"
            >
              <div className="text-center border-b border-dashed border-black pb-2 mb-2">
                <p className="font-bold text-sm uppercase">{settings?.cafeName || 'Cafe Crunch'}</p>
                <p className="text-[10px]">{settings?.address}</p>
                <p className="text-[10px]">Ph: {settings?.phone}</p>
                <p className="text-[10px]">GSTIN: {settings?.gstin}</p>
              </div>
              <div className="flex justify-between text-[10px] mb-2">
                <span>Bill: {bill.billNumber}</span>
                <span>{bill.type?.toUpperCase()} {bill.tableNumber}</span>
              </div>
              <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1">
                {bill.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="truncate max-w-[140px]">{item.name} x{item.qty}</span>
                    <span>₹{Number(item.total).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>Subtotal</span><span>₹{Number(bill.subtotal).toFixed(2)}</span></div>
                {Number(bill.discountAmount) > 0 && (
                  <div className="flex justify-between"><span>Discount</span><span>-₹{Number(bill.discountAmount).toFixed(2)}</span></div>
                )}
                <div className="flex justify-between"><span>CGST (2.5%)</span><span>₹{(Number(bill.gstAmount) / 2).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>SGST (2.5%)</span><span>₹{(Number(bill.gstAmount) / 2).toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-xs border-t border-dashed border-black pt-1 mt-1">
                  <span>TOTAL</span>
                  <span>₹{Number(bill.grandTotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>Paid via</span>
                  <span className="uppercase">{bill.paymentMethod}</span>
                </div>
              </div>
              <p className="text-center text-[10px] mt-3 border-t border-dashed border-black pt-2">
                {settings?.receiptFooter || 'Thank you! Visit again.'}
              </p>
              <p className="text-center text-[9px] mt-1 font-semibold">
                ★ Review us: {reviewUrl}
              </p>
            </div>
          ) : (
            <div className="bg-white text-slate-900 p-8 rounded-2xl w-full shadow">
              <div className="flex justify-between border-b pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold">{settings?.cafeName || 'Cafe Crunch'}</h2>
                  <p className="text-xs text-slate-500">{settings?.address}</p>
                  <p className="text-xs text-slate-500">GSTIN: {settings?.gstin}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-sm">{bill.billNumber}</p>
                  <p>{new Date(bill.createdAt || Date.now()).toLocaleString('en-IN')}</p>
                  <p className="uppercase font-semibold mt-1">{bill.paymentMethod} • {bill.paymentStatus}</p>
                </div>
              </div>
              <table className="w-full text-xs mb-4">
                <thead>
                  <tr className="border-b text-left text-slate-500">
                    <th className="py-2">Item</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Rate</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {bill.items.map((item, i) => (
                    <tr key={i}>
                      <td className="py-2 font-medium">{item.name}</td>
                      <td className="py-2 text-center">{item.qty}</td>
                      <td className="py-2 text-right">₹{Number(item.price).toFixed(2)}</td>
                      <td className="py-2 text-right font-semibold">₹{Number(item.total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t pt-3 space-y-1 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>₹{Number(bill.subtotal).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>-₹{Number(bill.discountAmount || 0).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>GST (5%)</span><span>₹{Number(bill.gstAmount).toFixed(2)}</span></div>
                <div className="flex justify-between text-base font-extrabold pt-2 border-t">
                  <span>Grand Total</span>
                  <span>₹{Number(bill.grandTotal).toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
