import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Calculator, Globe, UtensilsCrossed, Package, Users,
  MessageCircle, Truck, Receipt, BarChart3, StickyNote, Briefcase,
  Shield, Settings, LogOut, Flame, ExternalLink, AlertTriangle, Menu, X, Sun, Moon, Palette, Star
} from 'lucide-react';
import { apiFetch, getToken } from './api';
import LoginPortal from './components/LoginPortal';
import POSBilling from './components/POSBilling';
import OnlineOrders from './components/OnlineOrders';
import { MenuManagement, InventoryModule } from './components/MenuAndInventory';
import { CustomersCRM, WhatsAppReminders, PurchasesERP } from './components/CrmAndPurchases';
import {
  BillsHistory, ReportsModule, StickyNotesModule,
  StaffManagementModule, SettingsModule
} from './components/OperationsModules';
import BusinessTools from './components/BusinessTools';
import SiteCustomizer from './components/SiteCustomizer';
import FeedbackReviews from './components/FeedbackReviews';
import ReceiptModal from './components/ReceiptModal';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard' },
  { id: 'pos', label: 'POS Billing', icon: Calculator, perm: 'pos' },
  { id: 'online_orders', label: 'Cafe Crunch Orders', icon: Globe, perm: 'online_orders', badgeKey: 'pendingOnlineOrdersCount' },
  { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed, perm: 'menu' },
  { id: 'site_customizer', label: 'Website & Cards', icon: Palette, perm: 'settings' },
  { id: 'inventory', label: 'Inventory', icon: Package, perm: 'inventory', badgeKey: 'lowStockCount' },
  { id: 'customers', label: 'Customers / Khata', icon: Users, perm: 'customers' },
  { id: 'whatsapp', label: 'WhatsApp Reminders', icon: MessageCircle, perm: 'whatsapp' },
  { id: 'purchases', label: 'Purchases / ERP', icon: Truck, perm: 'purchases' },
  { id: 'bills', label: 'Bills History', icon: Receipt, perm: 'bills' },
  { id: 'reports', label: 'Reports & GST', icon: BarChart3, perm: 'reports' },
  { id: 'sticky_notes', label: 'Sticky Notes', icon: StickyNote, perm: 'sticky_notes' },
  { id: 'reviews', label: 'Feedback & Reviews', icon: Star, perm: 'reports' },
  { id: 'business_tools', label: 'Business Tools', icon: Briefcase, perm: 'business_tools' },
  { id: 'staff', label: 'Staff Management', icon: Shield, perm: 'staff' },
  { id: 'settings', label: 'Settings', icon: Settings, perm: 'settings' }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [portalMode, setPortalMode] = useState(() => localStorage.getItem('cc_portal_mode') || 'admin');
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('cc_admin_theme') || 'dark');

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('cc_admin_theme', next);
  }

  const [stats, setStats] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bills, setBills] = useState([]);
  const [onlineOrders, setOnlineOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [notes, setNotes] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [reports, setReports] = useState(null);
  const [settings, setSettings] = useState({});
  const [convertedBill, setConvertedBill] = useState(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiFetch('/auth/me')
      .then((u) => {
        setUser(u);
        if (u.role !== 'admin') {
          setPortalMode('staff');
          setActiveTab(u.permissions?.[0] || 'pos');
        }
      })
      .catch(() => localStorage.removeItem('cc_token'))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (user) refreshAll();
  }, [user]);

  async function refreshAll() {
    try {
      const [
        st, prods, cats, bls, ords, custs, sups, purs, nts, att, exps, stf, reps, sets
      ] = await Promise.all([
        apiFetch('/dashboard/stats'),
        apiFetch('/products'),
        apiFetch('/categories'),
        apiFetch('/bills'),
        apiFetch('/online-orders'),
        apiFetch('/customers'),
        apiFetch('/suppliers'),
        apiFetch('/purchases'),
        apiFetch('/sticky-notes'),
        apiFetch('/attendance'),
        apiFetch('/expenses'),
        apiFetch('/staff'),
        apiFetch('/reports'),
        apiFetch('/settings')
      ]);
      setStats(st); setProducts(prods); setCategories(cats); setBills(bls);
      setOnlineOrders(ords); setCustomers(custs); setSuppliers(sups);
      setPurchases(purs); setNotes(nts); setAttendance(att);
      setExpenses(exps); setStaffList(stf); setReports(reps); setSettings(sets);
    } catch (err) {
      console.error('Failed loading dashboard data:', err);
    }
  }

  function handleLogin(loggedUser, mode) {
    setUser(loggedUser);
    setPortalMode(mode);
    if (loggedUser.role !== 'admin' || mode === 'staff') {
      setActiveTab(loggedUser.permissions?.includes('pos') ? 'pos' : (loggedUser.permissions?.[0] || 'pos'));
    } else {
      setActiveTab('dashboard');
    }
  }

  function handleLogout() {
    localStorage.removeItem('cc_token');
    setUser(null);
  }

  if (checkingAuth) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">Loading Cafe Crunch POS...</div>;
  }

  if (!user) {
    return <LoginPortal onLogin={handleLogin} />;
  }

  const isStaffPortal = user.role !== 'admin' || portalMode === 'staff';
  const visibleNav = NAV_ITEMS.filter((item) => {
    if (user.role === 'admin') return true;
    return (user.permissions || []).includes(item.perm);
  });

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 flex ${theme === 'light' ? 'light-theme' : ''}`}>
      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 border-r border-white/10 flex flex-col justify-between transition-transform ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-5 px-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950">
                <Flame className="w-5 h-5 fill-slate-950" />
              </div>
              <div>
                <p className="font-extrabold text-sm text-white leading-none">Cafe Crunch POS</p>
                <p className="text-[10px] font-bold uppercase tracking-wider mt-0.5 text-amber-400">
                  {isStaffPortal ? 'Staff Portal' : 'Admin Dashboard'}
                </p>
              </div>
            </div>
            <button onClick={() => setMobileMenu(false)} className="lg:hidden p-1 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const badgeVal = item.badgeKey ? stats[item.badgeKey] : 0;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                    activeTab === item.id
                      ? 'bg-amber-500 text-slate-950 font-extrabold'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" /> {item.label}
                  </span>
                  {badgeVal > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        activeTab === item.id ? 'bg-slate-950 text-amber-400' : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {badgeVal}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <a
            href={import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173'}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-amber-300"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open Cafe Crunch Site
          </a>
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] uppercase text-slate-400">{user.role}</p>
            </div>
            <button onClick={handleLogout} title="Logout" className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <p className="text-center text-[10px] text-slate-500 pt-1 font-semibold">
            Developed by INMY
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-14 border-b border-white/10 bg-slate-900/60 backdrop-blur px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenu(true)} className="lg:hidden p-2 rounded-xl bg-white/5">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-bold text-sm text-white">
              {settings?.cafeName || 'Cafe Crunch'} — {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
              className="p-2 rounded-xl bg-white/5 border border-white/10 hover:border-amber-400 text-amber-400"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <span className={`px-2.5 py-1 rounded-full font-bold ${
              isStaffPortal ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
            }`}>
              {isStaffPortal ? 'Staff Portal Active' : 'Admin Mode'}
            </span>
          </div>
        </header>

        <main className="flex-1 min-w-0 w-full p-3 sm:p-6 overflow-y-auto overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
                  <p className="text-xs text-slate-400 font-semibold">Today's Sales</p>
                  <p className="text-3xl font-extrabold text-amber-400 mt-1">₹{stats.todaysSales || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">{stats.todaysBillsCount || 0} bills today</p>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
                  <p className="text-xs text-slate-400 font-semibold">Total Revenue</p>
                  <p className="text-3xl font-extrabold text-white mt-1">₹{stats.totalRevenue || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">{stats.totalBillsCount || 0} completed bills</p>
                </div>
                <div
                  onClick={() => setActiveTab('online_orders')}
                  className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 cursor-pointer hover:bg-slate-900/80"
                >
                  <p className="text-xs text-amber-300 font-semibold">Cafe Crunch Online Orders</p>
                  <p className="text-3xl font-extrabold text-white mt-1">{stats.pendingOnlineOrdersCount || 0}</p>
                  <p className="text-xs text-amber-400 mt-1">Pending / Active → View</p>
                </div>
                <div
                  onClick={() => setActiveTab('inventory')}
                  className="bg-slate-900 border border-rose-500/30 rounded-2xl p-5 cursor-pointer hover:bg-slate-900/80"
                >
                  <p className="text-xs text-rose-300 font-semibold">Low Stock Alerts</p>
                  <p className="text-3xl font-extrabold text-white mt-1">{stats.lowStockCount || 0}</p>
                  <p className="text-xs text-rose-400 mt-1">Items need restocking →</p>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-sm text-white">Recent POS Bills</h3>
                    <button onClick={() => setActiveTab('bills')} className="text-xs text-amber-400 font-semibold">View All</button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {(stats.recentBills || []).map((b) => (
                      <div key={b._id} className="flex justify-between p-3 rounded-xl bg-slate-950">
                        <div>
                          <span className="font-mono font-bold text-amber-400">{b.billNumber}</span> • {b.customerName}
                        </div>
                        <span className="font-extrabold text-white">₹{b.grandTotal}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" /> Low Stock Items
                    </h3>
                    <button onClick={() => setActiveTab('purchases')} className="text-xs text-amber-400 font-semibold">Restock via ERP</button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {(stats.lowStockProducts || []).length === 0 ? (
                      <p className="text-slate-400">All inventory levels are healthy.</p>
                    ) : (
                      (stats.lowStockProducts || []).map((p) => (
                        <div key={p._id} className="flex justify-between p-3 rounded-xl bg-slate-950">
                          <span className="font-semibold text-white">{p.name}</span>
                          <span className="text-rose-400 font-extrabold">{p.stock} left</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pos' && (
            <POSBilling
              products={products}
              categories={categories}
              customers={customers}
              settings={settings}
              onDataChanged={refreshAll}
            />
          )}

          {activeTab === 'online_orders' && (
            <OnlineOrders
              orders={onlineOrders}
              onRefresh={refreshAll}
              onBillCreated={(bill) => setConvertedBill(bill)}
            />
          )}

          {activeTab === 'menu' && (
            <MenuManagement products={products} categories={categories} onRefresh={refreshAll} />
          )}

          {activeTab === 'site_customizer' && (
            <SiteCustomizer settings={settings} categories={categories} products={products} onRefresh={refreshAll} />
          )}

          {activeTab === 'inventory' && (
            <InventoryModule products={products} onRefresh={refreshAll} />
          )}

          {activeTab === 'customers' && (
            <CustomersCRM customers={customers} onRefresh={refreshAll} />
          )}

          {activeTab === 'whatsapp' && (
            <WhatsAppReminders customers={customers} settings={settings} />
          )}

          {activeTab === 'purchases' && (
            <PurchasesERP suppliers={suppliers} purchases={purchases} products={products} onRefresh={refreshAll} />
          )}

          {activeTab === 'bills' && (
            <BillsHistory bills={bills} settings={settings} />
          )}

          {activeTab === 'reports' && <ReportsModule reports={reports} />}

          {activeTab === 'sticky_notes' && (
            <StickyNotesModule notes={notes} onRefresh={refreshAll} />
          )}

          {activeTab === 'reviews' && <FeedbackReviews />}

          {activeTab === 'business_tools' && (
            <BusinessTools
              bills={bills}
              products={products}
              categories={categories}
              customers={customers}
              suppliers={suppliers}
              purchases={purchases}
              attendance={attendance}
              expenses={expenses}
              staffList={staffList}
              onRefresh={refreshAll}
            />
          )}

          {activeTab === 'staff' && (
            <StaffManagementModule staffList={staffList} onRefresh={refreshAll} />
          )}

          {activeTab === 'settings' && (
            <SettingsModule settings={settings} onRefresh={refreshAll} />
          )}
        </main>
      </div>

      <ReceiptModal
        bill={convertedBill}
        settings={settings}
        mode="thermal"
        onClose={() => setConvertedBill(null)}
      />
    </div>
  );
}
