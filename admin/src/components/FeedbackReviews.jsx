import React, { useEffect, useState } from 'react';
import { Star, MessageSquareWarning, CheckCircle2, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';

export default function FeedbackReviews() {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'internal' | 'public'

  useEffect(() => {
    loadReviews();
  }, []);

  async function loadReviews() {
    try {
      const list = await apiFetch('/reviews');
      setReviews(list);
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteReview(id) {
    if (!confirm('Delete this review?')) return;
    await apiFetch(`/reviews/${id}`, { method: 'DELETE' });
    loadReviews();
  }

  const filtered = reviews.filter((r) => {
    const rating = Number(r.rating);
    if (filter === 'public') return rating >= 4.5;
    if (filter === 'internal') return rating < 4.5;
    return true;
  });

  const internalCount = reviews.filter((r) => Number(r.rating) < 4.5).length;
  const publicCount = reviews.filter((r) => Number(r.rating) >= 4.5).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" /> Feedback & Reviews
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Reviews rated 4.5★ or 5★ appear on the Cafe Crunch Website. Ratings below 4.5★ stay private here as internal feedback.
          </p>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-2 rounded-xl font-bold ${
              filter === 'all' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 border border-white/10 text-slate-300'
            }`}
          >
            All ({reviews.length})
          </button>
          <button
            onClick={() => setFilter('internal')}
            className={`px-3.5 py-2 rounded-xl font-bold ${
              filter === 'internal' ? 'bg-rose-500 text-white' : 'bg-slate-900 border border-white/10 text-rose-300'
            }`}
          >
            Internal Feedback &lt; 4.5★ ({internalCount})
          </button>
          <button
            onClick={() => setFilter('public')}
            className={`px-3.5 py-2 rounded-xl font-bold ${
              filter === 'public' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 border border-white/10 text-emerald-300'
            }`}
          >
            Live on Website ≥ 4.5★ ({publicCount})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-10 text-center text-slate-400 text-sm">
          No reviews in this category yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((r) => {
            const isPublic = Number(r.rating) >= 4.5;
            return (
              <div
                key={r._id}
                className={`bg-slate-900 border rounded-2xl p-5 space-y-3 ${
                  isPublic ? 'border-emerald-500/30' : 'border-rose-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white text-sm">{r.customerName}</h3>
                    {r.billNumber && <p className="text-[11px] font-mono text-slate-400">Bill: {r.billNumber}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-extrabold">
                      {r.rating} ★
                    </span>
                    <button onClick={() => deleteReview(r._id)} className="p-1.5 rounded-lg bg-white/5 text-rose-400 hover:bg-rose-500/20">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">"{r.comment}"</p>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                  {isPublic ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Live on Website
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
                      <MessageSquareWarning className="w-3.5 h-3.5" /> Internal Feedback Only
                    </span>
                  )}
                  <span className="text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
