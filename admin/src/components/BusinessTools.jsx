import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Users, Truck, UserCheck, BookOpen, Package, FolderKanban,
  Headphones, Download, Plus, FileText, CheckCircle2, Clock, AlertTriangle, Trash2
} from 'lucide-react';
import { apiFetch } from '../api';

const TABS = [
  { id: 'bi', label: 'Power BI Analytics', icon: BarChart3 },
  { id: 'crm', label: 'CRM & Pipeline', icon: Users },
  { id: 'erp', label: 'ERP Operations', icon: Truck },
  { id: 'hrms', label: 'Staff & HRMS', icon: UserCheck },
  { id: 'accounting', label: 'Accounting & Finance', icon: BookOpen },
  { id: 'inventory', label: 'Inventory Valuation', icon: Package },
  { id: 'projects', label: 'Projects & Tasks', icon: FolderKanban },
  { id: 'helpdesk', label: 'Helpdesk & SLA', icon: Headphones }
];

export function calcMonthsWorked(joinDate) {
  if (!joinDate) return 0;
  const start = new Date(joinDate);
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  return Math.max(0, months);
}

function openPrintableHtml(title, bodyHtml) {
  const win = window.open('', '_blank', 'width=800,height=650');
  if (!win) return;
  win.document.write(`<!doctype html><html><head><title>${title}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
      h1 { margin: 0 0 4px; font-size: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; font-size: 13px; }
      th { background: #f8fafc; }
      .total { font-weight: bold; font-size: 15px; background: #fef3c7; }
    </style>
  </head><body>${bodyHtml}<script>window.onload=()=>window.print();</script></body></html>`);
  win.document.close();
}

export function downloadSalarySlipPdf(emp, calc) {
  openPrintableHtml(`Salary Slip - ${emp.name}`, `
    <h1>Cafe Crunch — Official Salary Slip</h1>
    <p>Employee: <strong>${emp.name}</strong> (${emp.role?.toUpperCase()}) | Join Date: ${emp.joinDate || 'N/A'} (${calcMonthsWorked(emp.joinDate)} months)</p>
    <table>
      <tr><th>Component</th><th>Details</th><th>Amount (₹)</th></tr>
      <tr><td>Base Salary</td><td>Monthly Fixed</td><td>₹${calc.baseSalary.toFixed(2)}</td></tr>
      <tr><td>Present Days Pay</td><td>${calc.attendanceDays} day(s) × ₹${calc.perDayPay}</td><td>+₹${calc.presentPay.toFixed(2)}</td></tr>
      <tr><td>Half Days Pay</td><td>${calc.halfDays} day(s) × ₹${(calc.perDayPay / 2).toFixed(2)}</td><td>+₹${calc.halfDayPay.toFixed(2)}</td></tr>
      <tr><td>Bonus</td><td>Performance / Incentive</td><td>+₹${calc.bonus.toFixed(2)}</td></tr>
      <tr><td>Leave Deduction</td><td>${calc.leavesTaken} leave(s) × ₹${calc.leaveDeductionPerDay}</td><td>-₹${calc.leaveDeduction.toFixed(2)}</td></tr>
      <tr class="total"><td colspan="2">Net Payable (Attendance: ${calc.attendancePct}%)</td><td>₹${calc.netPayable.toFixed(2)}</td></tr>
    </table>
  `);
}

export function downloadSalaryReceiptPdf(payout) {
  openPrintableHtml(`Salary Receipt - ${payout.staffName}`, `
    <h1>Cafe Crunch — Salary Payout Receipt</h1>
    <p>Receipt #: <strong>${payout.receiptNumber}</strong> | Date: ${new Date(payout.paidAt).toLocaleString('en-IN')}</p>
    <table>
      <tr><th>Employee</th><td>${payout.staffName}</td></tr>
      <tr><th>Month / Period</th><td>${payout.period}</td></tr>
      <tr><th>Attendance</th><td>${payout.attendanceDays} Present, ${payout.halfDays} Half, ${payout.leavesTaken} Leave</td></tr>
      <tr><th>Payment Mode</th><td>${payout.paymentMethod?.toUpperCase() || 'BANK'}</td></tr>
      <tr class="total"><th>Amount Paid</th><td>₹${Number(payout.netPayable).toFixed(2)}</td></tr>
    </table>
  `);
}

export default function BusinessTools({
  bills = [], products = [], categories = [], customers = [],
  suppliers = [], purchases = [], attendance = [], expenses = [],
  staffList = [], onRefresh
}) {
  const [activeTab, setActiveTab] = useState('bi');

  // Extra Business Tools states
  const [leads, setLeads] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [jobCards, setJobCards] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tickets, setTickets] = useState([]);

  // BI Filters
  const [biFrom, setBiFrom] = useState('');
  const [biTo, setBiTo] = useState('');
  const [biPayment, setBiPayment] = useState('all');
  const [biCategory, setBiCategory] = useState('all');

  // Forms
  const [leadForm, setLeadForm] = useState({ name: '', phone: '', source: 'Walk-in', value: 2500, stage: 'New', followUp: '' });
  const [transferForm, setTransferForm] = useState({ fromBranch: 'Main Kitchen', toBranch: 'Indiranagar', itemName: '', qty: 10 });
  const [jobForm, setJobForm] = useState({ title: '', assignedTo: '', priority: 'High' });
  const [onboardForm, setOnboardForm] = useState({
    name: '', email: '', password: 'staff123', role: 'staff',
    joinDate: new Date().toISOString().slice(0, 10),
    salary: 15000, perDayPay: 500, bonus: 0, leaveDeductionPerDay: 500
  });
  const [expForm, setExpForm] = useState({ title: '', category: 'Operations', amount: '', type: 'expense' });
  const [projForm, setProjForm] = useState({ title: '', owner: '', dueDate: '' });
  const [ticketForm, setTicketForm] = useState({ subject: '', requester: '', priority: 'Medium', slaHours: 4 });

  useEffect(() => {
    loadBusinessData();
  }, []);

  async function loadBusinessData() {
    try {
      const [l, tr, jc, py, pr, tk] = await Promise.all([
        apiFetch('/crm-leads'),
        apiFetch('/erp-transfers'),
        apiFetch('/erp-jobcards'),
        apiFetch('/salary-payouts'),
        apiFetch('/projects'),
        apiFetch('/helpdesk')
      ]);
      setLeads(l); setTransfers(tr); setJobCards(jc);
      setPayouts(py); setProjects(pr); setTickets(tk);
    } catch (err) {
      console.error(err);
    }
  }

  // Power BI Analytics Calculations
  const biStats = useMemo(() => {
    const productCatMap = Object.fromEntries(products.map((p) => [p.name, p.category]));
    const filteredBills = bills.filter((b) => {
      if (b.status !== 'completed') return false;
      const d = (b.createdAt || '').slice(0, 10);
      if (biFrom && d < biFrom) return false;
      if (biTo && d > biTo) return false;
      if (biPayment !== 'all' && b.paymentMethod !== biPayment) return false;
      if (biCategory !== 'all') {
        const hasCat = (b.items || []).some((i) => productCatMap[i.name] === biCategory);
        if (!hasCat) return false;
      }
      return true;
    });

    const totalRevenue = filteredBills.reduce((s, b) => s + Number(b.grandTotal || 0), 0);
    const totalExpenses = expenses.filter((e) => e.type === 'expense').reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = totalRevenue - totalExpenses;

    const byPayment = ['cash', 'upi', 'card', 'khata'].map((m) => ({
      mode: m,
      total: filteredBills.filter((b) => b.paymentMethod === m).reduce((s, b) => s + Number(b.grandTotal || 0), 0)
    }));

    const itemCounts = {};
    filteredBills.forEach((b) => {
      (b.items || []).forEach((i) => {
        itemCounts[i.name] = (itemCounts[i.name] || 0) + Number(i.qty || 1);
      });
    });
    const topItems = Object.entries(itemCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const trendMap = {};
    filteredBills.forEach((b) => {
      const day = (b.createdAt || '').slice(0, 10);
      trendMap[day] = (trendMap[day] || 0) + Number(b.grandTotal || 0);
    });
    const trend = Object.entries(trendMap).sort((a, b) => a[0].localeCompare(b[0]));

    return { filteredBills, totalRevenue, totalExpenses, netProfit, byPayment, topItems, trend };
  }, [bills, expenses, products, biFrom, biTo, biPayment, biCategory]);

  function exportBiCsv() {
    const rows = [
      ['Bill #', 'Date', 'Customer', 'Payment', 'Total'],
      ...biStats.filteredBills.map((b) => [b.billNumber, b.createdAt, b.customerName, b.paymentMethod, b.grandTotal])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cafe-crunch-powerbi-export.csv';
    a.click();
  }

  // Staff Attendance (1/Day Rule) & HRMS Salary Calculations
  const todayKey = new Date().toISOString().slice(0, 10);
  const employees = staffList.filter((s) => s.role !== 'admin');

  function getEmployeeMetrics(emp) {
    const logs = attendance.filter((a) => a.staffId === emp._id);
    const todayEntry = logs.find((a) => a.date === todayKey);
    const attendanceDays = logs.filter((a) => a.status === 'present').length;
    const halfDays = logs.filter((a) => a.status === 'half-day').length;
    const leavesTaken = logs.filter((a) => a.status === 'leave').length;
    const totalDays = logs.length || 1;
    const attendancePct = Number((((attendanceDays + halfDays * 0.5) / totalDays) * 100).toFixed(1));

    const baseSalary = Number(emp.salary || 15000);
    const perDayPay = Number(emp.perDayPay ?? 500);
    const bonus = Number(emp.bonus ?? 0);
    const leaveDeductionPerDay = Number(emp.leaveDeductionPerDay ?? 500);

    const presentPay = attendanceDays * perDayPay;
    const halfDayPay = halfDays * (perDayPay / 2);
    const leaveDeduction = leavesTaken * leaveDeductionPerDay;
    const netPayable = Math.max(0, baseSalary + presentPay + halfDayPay + bonus - leaveDeduction);

    return {
      todayEntry, attendanceDays, halfDays, leavesTaken, attendancePct,
      baseSalary, perDayPay, bonus, leaveDeductionPerDay, presentPay, halfDayPay, leaveDeduction, netPayable
    };
  }

  async function markAttendance(emp, status) {
    try {
      await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          staffId: emp._id,
          staffName: emp.name,
          date: todayKey,
          status
        })
      });
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function recordSalaryPayout(emp, calc) {
    await apiFetch('/salary-payouts', {
      method: 'POST',
      body: JSON.stringify({
        receiptNumber: `SAL-${Date.now().toString().slice(-5)}`,
        staffId: emp._id,
        staffName: emp.name,
        period: new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
        attendanceDays: calc.attendanceDays,
        halfDays: calc.halfDays,
        leavesTaken: calc.leavesTaken,
        netPayable: calc.netPayable,
        paymentMethod: 'bank',
        paidAt: new Date().toISOString()
      })
    });
    loadBusinessData();
  }

  async function onboardStaff(e) {
    e.preventDefault();
    await apiFetch('/staff', {
      method: 'POST',
      body: JSON.stringify({
        ...onboardForm,
        salary: Number(onboardForm.salary),
        perDayPay: Number(onboardForm.perDayPay),
        bonus: Number(onboardForm.bonus),
        leaveDeductionPerDay: Number(onboardForm.leaveDeductionPerDay),
        permissions: ['pos', 'online_orders', 'sticky_notes', 'business_tools']
      })
    });
    setOnboardForm({ ...onboardForm, name: '', email: '' });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Sub-module Navigation */}
      <div className="flex flex-wrap gap-2 bg-slate-900 border border-white/10 p-2 rounded-2xl">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Power BI Analytics */}
      {activeTab === 'bi' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-white/10 p-4 rounded-2xl text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={biFrom} onChange={(e) => setBiFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <input type="date" value={biTo} onChange={(e) => setBiTo(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <select value={biPayment} onChange={(e) => setBiPayment(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
                <option value="all">All Payment Modes</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="khata">Khata</option>
              </select>
              <select value={biCategory} onChange={(e) => setBiCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
                <option value="all">All Categories</option>
                {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <button onClick={exportBiCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">
              <Download className="w-3.5 h-3.5" /> Export Excel / CSV
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Filtered Revenue</p>
              <p className="text-3xl font-extrabold text-amber-400 mt-1">₹{biStats.totalRevenue.toFixed(2)}</p>
            </div>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Operating Expenses</p>
              <p className="text-3xl font-extrabold text-rose-400 mt-1">₹{biStats.totalExpenses.toFixed(2)}</p>
            </div>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Net Profit</p>
              <p className={`text-3xl font-extrabold mt-1 ${biStats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ₹{biStats.netProfit.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Revenue Trend</h3>
              {biStats.trend.length === 0 ? <p className="text-xs text-slate-400">No data in range.</p> : biStats.trend.map(([day, val]) => (
                <div key={day} className="space-y-1 text-xs">
                  <div className="flex justify-between"><span>{day}</span><span className="font-bold">₹{val.toFixed(0)}</span></div>
                  <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, (val / Math.max(1, biStats.totalRevenue)) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Payment Mode Breakdown</h3>
              {biStats.byPayment.map((p) => (
                <div key={p.mode} className="flex justify-between text-xs p-2.5 rounded-xl bg-slate-950">
                  <span className="uppercase font-bold text-slate-300">{p.mode}</span>
                  <span className="font-extrabold text-amber-400">₹{p.total.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Top Selling Items</h3>
              {biStats.topItems.map(([name, qty]) => (
                <div key={name} className="flex justify-between text-xs p-2.5 rounded-xl bg-slate-950">
                  <span className="font-semibold text-white truncate max-w-[170px]">{name}</span>
                  <span className="font-bold text-emerald-400">{qty} sold</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. CRM & Pipeline */}
      {activeTab === 'crm' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/crm-leads', { method: 'POST', body: JSON.stringify(leadForm) });
              setLeadForm({ name: '', phone: '', source: 'Walk-in', value: 2500, stage: 'New', followUp: '' });
              loadBusinessData();
            }}
            className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-6 gap-2 text-xs"
          >
            <input required value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} placeholder="Lead / Event Name *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input required value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} placeholder="Phone *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input value={leadForm.source} onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })} placeholder="Source" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={leadForm.value} onChange={(e) => setLeadForm({ ...leadForm, value: Number(e.target.value) })} placeholder="Est. Value ₹" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="date" value={leadForm.followUp} onChange={(e) => setLeadForm({ ...leadForm, followUp: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <button className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">+ Add Lead</button>
          </form>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Follow-up Pipeline</h3>
              {leads.length === 0 ? <p className="text-xs text-slate-400">No leads added yet.</p> : leads.map((l) => (
                <div key={l._id} className="p-3 rounded-xl bg-slate-950 flex items-center justify-between text-xs gap-2">
                  <div>
                    <p className="font-bold text-white">{l.name} • ₹{l.value}</p>
                    <p className="text-slate-400">{l.phone} • Follow-up: {l.followUp || 'TBD'}</p>
                  </div>
                  <select
                    value={l.stage}
                    onChange={async (e) => {
                      await apiFetch(`/crm-leads/${l._id}`, { method: 'PUT', body: JSON.stringify({ stage: e.target.value }) });
                      loadBusinessData();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/10"
                  >
                    {['New', 'Contacted', 'Proposal', 'Won', 'Lost'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Customer Spending & Khata Summary</h3>
              {customers.map((c) => (
                <div key={c._id} className="p-3 rounded-xl bg-slate-950 flex justify-between text-xs">
                  <span className="font-bold text-white">{c.name} ({c.visits} visits)</span>
                  <span>Spent: <strong className="text-emerald-400">₹{c.totalSpent}</strong> | Due: <strong className="text-rose-400">₹{c.khataBalance}</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. ERP Operations */}
      {activeTab === 'erp' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-white">Multi-Branch Stock Transfers</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/erp-transfers', { method: 'POST', body: JSON.stringify({ ...transferForm, status: 'Dispatched' }) });
                setTransferForm({ ...transferForm, itemName: '' });
                loadBusinessData();
              }}
              className="grid grid-cols-2 gap-2 text-xs"
            >
              <input value={transferForm.fromBranch} onChange={(e) => setTransferForm({ ...transferForm, fromBranch: e.target.value })} placeholder="From Branch" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <input value={transferForm.toBranch} onChange={(e) => setTransferForm({ ...transferForm, toBranch: e.target.value })} placeholder="To Branch" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <input required value={transferForm.itemName} onChange={(e) => setTransferForm({ ...transferForm, itemName: e.target.value })} placeholder="Item / Ingredient *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <input type="number" value={transferForm.qty} onChange={(e) => setTransferForm({ ...transferForm, qty: Number(e.target.value) })} placeholder="Qty" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <button className="col-span-2 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Create Stock Transfer</button>
            </form>
            <div className="space-y-2 text-xs">
              {transfers.map((tr) => (
                <div key={tr._id} className="p-3 rounded-xl bg-slate-950 flex justify-between">
                  <span>{tr.itemName} (×{tr.qty}): {tr.fromBranch} → {tr.toBranch}</span>
                  <span className="text-amber-400 font-bold">{tr.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-white">Job Cards (Kitchen / Maintenance) & Suppliers ({suppliers.length})</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/erp-jobcards', { method: 'POST', body: JSON.stringify({ ...jobForm, status: 'Open' }) });
                setJobForm({ title: '', assignedTo: '', priority: 'High' });
                loadBusinessData();
              }}
              className="grid grid-cols-3 gap-2 text-xs"
            >
              <input required value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder="Job Card Title *" className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <input value={jobForm.assignedTo} onChange={(e) => setJobForm({ ...jobForm, assignedTo: e.target.value })} placeholder="Assignee" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
              <button className="col-span-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 font-bold">+ Create Job Card</button>
            </form>
            <div className="space-y-2 text-xs">
              {jobCards.map((j) => (
                <div key={j._id} className="p-3 rounded-xl bg-slate-950 flex justify-between items-center">
                  <span><strong>{j.title}</strong> ({j.assignedTo || 'Unassigned'})</span>
                  <button
                    onClick={async () => {
                      await apiFetch(`/erp-jobcards/${j._id}`, { method: 'PUT', body: JSON.stringify({ status: j.status === 'Open' ? 'Completed' : 'Open' }) });
                      loadBusinessData();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold"
                  >
                    {j.status}
                  </button>
                </div>
              ))}
              <p className="text-slate-400 pt-2">Total Purchases Recorded: {purchases.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* 4. Staff & HRMS (with 1/Day Attendance Rules, Tenure, Salary Slip & Payout Receipts) */}
      {activeTab === 'hrms' && (
        <div className="space-y-6">
          <form onSubmit={onboardStaff} className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
            <input required value={onboardForm.name} onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })} placeholder="Name *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input required type="email" value={onboardForm.email} onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })} placeholder="Email *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="date" value={onboardForm.joinDate} onChange={(e) => setOnboardForm({ ...onboardForm, joinDate: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={onboardForm.salary} onChange={(e) => setOnboardForm({ ...onboardForm, salary: e.target.value })} placeholder="Base Salary" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={onboardForm.perDayPay} onChange={(e) => setOnboardForm({ ...onboardForm, perDayPay: e.target.value })} placeholder="Per-Day Pay" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={onboardForm.bonus} onChange={(e) => setOnboardForm({ ...onboardForm, bonus: e.target.value })} placeholder="Bonus" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="number" value={onboardForm.leaveDeductionPerDay} onChange={(e) => setOnboardForm({ ...onboardForm, leaveDeductionPerDay: e.target.value })} placeholder="Leave Ded/Day" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <button className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">+ Onboard</button>
          </form>

          <div className="grid lg:grid-cols-2 gap-4">
            {employees.map((emp) => {
              const calc = getEmployeeMetrics(emp);
              const markedToday = Boolean(calc.todayEntry);
              return (
                <div key={emp._id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white">{emp.name}</h3>
                      <p className="text-xs text-slate-400">
                        Joined: {emp.joinDate || '2026-01-01'} ({calcMonthsWorked(emp.joinDate)} months tenure) • Attendance: <strong className="text-amber-400">{calc.attendancePct}%</strong>
                      </p>
                    </div>
                    {markedToday ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold uppercase">
                        Today: {calc.todayEntry.status}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 text-[11px] font-bold">
                        Today: Pending
                      </span>
                    )}
                  </div>

                  {/* 1/Day Attendance Buttons */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      disabled={markedToday}
                      onClick={() => markAttendance(emp, 'present')}
                      className="py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      Present (Full Day)
                    </button>
                    <button
                      disabled={markedToday}
                      onClick={() => markAttendance(emp, 'half-day')}
                      className="py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      Half Day (0.5)
                    </button>
                    <button
                      disabled={markedToday}
                      onClick={() => markAttendance(emp, 'leave')}
                      className="py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      Leave
                    </button>
                  </div>

                  {/* Salary Breakdown */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-white/5 text-xs space-y-1">
                    <div className="flex justify-between text-slate-400">
                      <span>Base (₹{calc.baseSalary}) + Present ({calc.attendanceDays}×₹{calc.perDayPay}) + Half ({calc.halfDays}×₹{calc.perDayPay / 2}) + Bonus (₹{calc.bonus})</span>
                    </div>
                    <div className="flex justify-between text-rose-400">
                      <span>Leave Deduction ({calc.leavesTaken} × ₹{calc.leaveDeductionPerDay})</span>
                      <span>-₹{calc.leaveDeduction}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-white pt-1 border-t border-white/10">
                      <span>Net Payable</span>
                      <span className="text-amber-400">₹{calc.netPayable.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => downloadSalarySlipPdf(emp, calc)}
                      className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" /> Salary Slip PDF
                    </button>
                    <button
                      onClick={() => recordSalaryPayout(emp, calc)}
                      className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Record Payout
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Payout History & Receipts */}
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-sm text-white">Salary Payout History & Receipts</h3>
            {payouts.length === 0 ? <p className="text-xs text-slate-400">No payouts recorded yet.</p> : payouts.map((py) => (
              <div key={py._id} className="p-3 rounded-xl bg-slate-950 flex items-center justify-between text-xs">
                <span><strong className="text-amber-400">{py.receiptNumber}</strong> • {py.staffName} ({py.period}) — <strong>₹{py.netPayable}</strong></span>
                <button onClick={() => downloadSalaryReceiptPdf(py)} className="px-3 py-1.5 rounded-lg bg-white/10 font-bold inline-flex items-center gap-1">
                  <Download className="w-3 h-3" /> Receipt PDF
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Accounting & Finance */}
      {activeTab === 'accounting' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/expenses', { method: 'POST', body: JSON.stringify({ ...expForm, amount: Number(expForm.amount) }) });
              setExpForm({ title: '', category: 'Operations', amount: '', type: 'expense' });
              onRefresh();
            }}
            className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-4 gap-3 text-xs"
          >
            <input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="Ledger Entry Title *" className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input required type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} placeholder="Amount ₹ *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <div className="flex gap-2">
              <select value={expForm.type} onChange={(e) => setExpForm({ ...expForm, type: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-950 border border-white/10">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <button className="flex-1 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Add</button>
            </div>
          </form>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
            {expenses.map((ex) => (
              <div key={ex._id} className="flex justify-between p-3 rounded-xl bg-slate-950">
                <span className="font-semibold text-white">{ex.title} ({ex.category})</span>
                <span className={ex.type === 'income' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {ex.type === 'income' ? '+' : '-'}₹{ex.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Inventory Valuation & Expiry */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Total Stock Valuation</p>
              <p className="text-3xl font-extrabold text-amber-400">
                ₹{products.reduce((s, p) => s + (Number(p.stock || 0) * Number(p.price || 0)), 0).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Low Stock Alerts</p>
              <p className="text-3xl font-extrabold text-rose-400">
                {products.filter((p) => (p.stock || 0) <= (p.lowStockThreshold || 10)).length}
              </p>
            </div>
          </div>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
            {products.map((p) => (
              <div key={p._id} className="flex justify-between items-center p-3 rounded-xl bg-slate-950">
                <span className="font-bold text-white">{p.name} ({p.stock} units × ₹{p.price})</span>
                <span className={(p.stock || 0) <= (p.lowStockThreshold || 10) ? 'text-rose-400 font-bold inline-flex items-center gap-1' : 'text-emerald-400 font-bold'}>
                  {(p.stock || 0) <= (p.lowStockThreshold || 10) && <AlertTriangle className="w-3.5 h-3.5" />}
                  Value: ₹{((p.stock || 0) * (p.price || 0)).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Projects & Tasks */}
      {activeTab === 'projects' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/projects', { method: 'POST', body: JSON.stringify({ ...projForm, status: 'To Do' }) });
              setProjForm({ title: '', owner: '', dueDate: '' });
              loadBusinessData();
            }}
            className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-4 gap-3 text-xs"
          >
            <input required value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} placeholder="Task / Project Name *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input value={projForm.owner} onChange={(e) => setProjForm({ ...projForm, owner: e.target.value })} placeholder="Owner" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input type="date" value={projForm.dueDate} onChange={(e) => setProjForm({ ...projForm, dueDate: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <button className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">+ Add Task</button>
          </form>
          <div className="space-y-2 text-xs">
            {projects.map((pr) => (
              <div key={pr._id} className="bg-slate-900 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
                <span><strong className="text-white">{pr.title}</strong> • {pr.owner || 'Team'} (Due: {pr.dueDate || 'TBD'})</span>
                <select
                  value={pr.status}
                  onChange={async (e) => {
                    await apiFetch(`/projects/${pr._id}`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) });
                    loadBusinessData();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10"
                >
                  {['To Do', 'In Progress', 'Done'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Helpdesk & SLA */}
      {activeTab === 'helpdesk' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/helpdesk', { method: 'POST', body: JSON.stringify({ ...ticketForm, status: 'Open' }) });
              setTicketForm({ subject: '', requester: '', priority: 'Medium', slaHours: 4 });
              loadBusinessData();
            }}
            className="bg-slate-900 border border-white/10 rounded-2xl p-4 grid sm:grid-cols-4 gap-3 text-xs"
          >
            <input required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Support Ticket Subject *" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <input value={ticketForm.requester} onChange={(e) => setTicketForm({ ...ticketForm, requester: e.target.value })} placeholder="Requester" className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10" />
            <select value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10">
              <option value="High">High (2h SLA)</option>
              <option value="Medium">Medium (4h SLA)</option>
              <option value="Low">Low (24h SLA)</option>
            </select>
            <button className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">+ Create Ticket</button>
          </form>
          <div className="space-y-2 text-xs">
            {tickets.map((t) => (
              <div key={t._id} className="bg-slate-900 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
                <span><strong className="text-white">{t.subject}</strong> • {t.priority} Priority (SLA: {t.slaHours}h)</span>
                <button
                  onClick={async () => {
                    await apiFetch(`/helpdesk/${t._id}`, { method: 'PUT', body: JSON.stringify({ status: t.status === 'Open' ? 'Resolved' : 'Open' }) });
                    loadBusinessData();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold"
                >
                  {t.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
