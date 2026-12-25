import React, { useState } from 'react';
import { Flame, ShieldCheck, Users, ArrowRight, Lock, Mail } from 'lucide-react';
import { apiFetch } from '../api';

export default function LoginPortal({ onLogin }) {
  const [portalType, setPortalType] = useState('admin'); // 'admin' | 'staff'
  const [email, setEmail] = useState('admin@cafecrunch.in');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function switchPortal(type) {
    setPortalType(type);
    setError('');
    if (type === 'admin') {
      setEmail('admin@cafecrunch.in');
      setPassword('admin123');
    } else {
      setEmail('staff@cafecrunch.in');
      setPassword('staff123');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, portalType })
      });
      localStorage.setItem('cc_token', data.token);
      localStorage.setItem('cc_portal_mode', portalType);
      onLogin(data.user, portalType);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/15 rounded-full blur-[120px]" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-orange-500/15 rounded-full blur-[120px]" />

      <div className="w-full max-w-md bg-slate-900/90 border border-white/10 rounded-3xl p-8 shadow-2xl relative z-10 backdrop-blur-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950">
            <Flame className="w-6 h-6 fill-slate-950" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Cafe Crunch POS</h1>
            <p className="text-xs text-amber-400 font-semibold">Admin & Staff Portal</p>
          </div>
        </div>

        {/* Portal Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-950 border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => switchPortal('admin')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition ${
              portalType === 'admin'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> Admin Login
          </button>
          <button
            type="button"
            onClick={() => switchPortal('staff')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition ${
              portalType === 'staff'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" /> Staff Portal
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-5">
          {portalType === 'admin'
            ? 'Full access to Dashboard, POS, Menu, Inventory, CRM/Khata, ERP, Reports & Staff Permissions.'
            : 'Dedicated Staff Portal for Cashier POS Billing, KOT, Cafe Crunch Online Orders, Attendance & Sticky Notes.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition ${
              portalType === 'admin'
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {loading ? 'Signing In...' : portalType === 'admin' ? 'Enter Admin Dashboard' : 'Enter Staff Portal'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 text-[11px] text-slate-400 flex justify-between">
          <span>Admin: admin@cafecrunch.in / admin123</span>
          <span>Staff: staff@cafecrunch.in / staff123</span>
        </div>
        <p className="text-center text-[11px] text-slate-500 mt-4 font-semibold">
          Developed by INMY
        </p>
      </div>
    </div>
  );
}
