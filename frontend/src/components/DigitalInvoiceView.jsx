import React, { useEffect, useState } from 'react';
import { Printer, ArrowLeft, CheckCircle2, Receipt, Star } from 'lucide-react';
import { fetchPublicInvoice, submitPublicReview } from '../api';

export default function DigitalInvoiceView({ billNumber, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    fetchPublicInvoice(billNumber)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [billNumber]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Receipt className="w-12 h-12 text-amber-400 mb-3" />
        <h2 className="text-2xl font-bold mb-2">Invoice Not Found</h2>
        <p className="text-slate-400 mb-6">{error}</p>
        <button onClick={onBack} className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-semibold">
          Back to Cafe Crunch
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading digital invoice...
      </div>
    );
  }

  const { bill, cafe } = data;

  return (
    <div className="min-h-screen bg-[#090B10] py-10 px-4">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-6 print:hidden">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-amber-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Cafe Crunch
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>

        <div className="bg-white text-slate-900 rounded-3xl p-8 shadow-2xl">
          <div className="flex items-start justify-between border-b border-slate-200 pb-6 mb-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">{cafe.cafeName || 'Cafe Crunch'}</h1>
              <p className="text-xs text-slate-500 mt-1">{cafe.address}</p>
              <p className="text-xs text-slate-500">Phone: {cafe.phone} • GSTIN: {cafe.gstin}</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> {bill.paymentStatus?.toUpperCase() || 'PAID'}
              </span>
              <p className="text-sm font-bold mt-2">{bill.billNumber}</p>
              <p className="text-xs text-slate-500">{new Date(bill.createdAt).toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-4 rounded-2xl">
            <div>
              <p className="text-slate-400 uppercase font-semibold">Customer</p>
              <p className="font-bold text-sm text-slate-800">{bill.customerName}</p>
              {bill.customerPhone && <p className="text-slate-600">{bill.customerPhone}</p>}
            </div>
            <div className="text-right">
              <p className="text-slate-400 uppercase font-semibold">Order Type</p>
              <p className="font-bold text-sm text-slate-800 uppercase">
                {bill.type} {bill.tableNumber ? `(${bill.tableNumber})` : ''}
              </p>
              <p className="text-slate-600 uppercase">Via {bill.paymentMethod}</p>
            </div>
          </div>

          <table className="w-full text-sm mb-6">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <th className="py-2">Item</th>
                <th className="py-2 text-center">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bill.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 font-medium">{item.name}</td>
                  <td className="py-3 text-center">{item.qty}</td>
                  <td className="py-3 text-right">₹{Number(item.price).toFixed(2)}</td>
                  <td className="py-3 text-right font-semibold">₹{Number(item.total).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>₹{Number(bill.subtotal).toFixed(2)}</span>
            </div>
            {Number(bill.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span>-₹{Number(bill.discountAmount).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>GST (CGST 2.5% + SGST 2.5%)</span>
              <span>₹{Number(bill.gstAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold border-t border-slate-200 pt-3">
              <span>Grand Total</span>
              <span>₹{Number(bill.grandTotal).toFixed(2)}</span>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-8">{cafe.receiptFooter || 'Thank you for visiting Cafe Crunch!'}</p>
        </div>

        {/* Review Widget Right Below the Bill */}
        <div className="print:hidden mt-6 bg-slate-900 border border-white/15 rounded-3xl p-6 text-white space-y-4">
          {reviewSubmitted ? (
            <div className="text-center py-3 space-y-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="font-bold text-base">Thank you for your feedback!</p>
              <p className="text-xs text-slate-400">Your review has been recorded for Bill {bill.billNumber}.</p>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitPublicReview({
                  customerName: bill.customerName,
                  customerPhone: bill.customerPhone,
                  billNumber: bill.billNumber,
                  rating,
                  comment
                });
                setReviewSubmitted(true);
              }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> Rate Your Cafe Crunch Experience
                </h3>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 4.5, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRating(val)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        rating === val ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white/5 text-slate-300 border-white/10'
                      }`}
                    >
                      {val}★
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows="2"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your feedback about the food & service..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-amber-400"
              />
              <button className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs">
                Submit Review
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
