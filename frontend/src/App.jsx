import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame, Coffee, Pizza, CupSoda, Sparkles, ShoppingBag, Search, Star,
  Clock, ShieldCheck, ArrowUpRight, Plus, Minus, MapPin, Phone, CheckCircle2,
  ChefHat, Zap, Award, X, Heart, User, LogOut, Tag, Sun, Moon, RefreshCw, History, Navigation
} from 'lucide-react';
import {
  fetchPublicMenu, trackOnlineOrder, fetchCustomerProfile, customerPhoneLogin,
  fetchCustomerOrders, fetchPublicReviews, submitPublicReview
} from './api';
import CartDrawer from './components/CartDrawer';
import DigitalInvoiceView from './components/DigitalInvoiceView';
import ProductDetailView from './components/ProductDetailView';

export default function App() {
  const [page, setPage] = useState('home'); // 'home' | 'menu' | 'combos' | 'wishlist' | 'product' | 'profile'
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('cc_theme') || 'light');

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cafe, setCafe] = useState({ cafeName: 'Cafe Crunch' });
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastProduct, setToastProduct] = useState(null);

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cc_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  const [customer, setCustomer] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [lastOrder, setLastOrder] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cc_last_order') || 'null');
    } catch {
      return null;
    }
  });
  const [orderHistory, setOrderHistory] = useState([]);
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState(null);

  const [invoiceBillNumber, setInvoiceBillNumber] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invoice') || '';
  });

  const [reviews, setReviews] = useState([]);
  const [reviewOpen, setReviewOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('review'));
  });
  const [reviewBillNo] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('review') || '';
  });
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitted, setRevSubmitted] = useState(false);

  useEffect(() => {
    loadMenu();
    fetchPublicReviews().then(setReviews);
    fetchCustomerProfile().then((c) => {
      if (c) {
        setCustomer(c);
        setRevName(c.name);
        loadCustomerOrders(c.phone);
      }
    });
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('cc_theme', next);
  }

  async function loadCustomerOrders(phone) {
    if (!phone) return;
    const list = await fetchCustomerOrders(phone);
    setOrderHistory(list);
    if (list.length > 0 && !lastOrder) {
      setLastOrder(list[0]);
      localStorage.setItem('cc_last_order', JSON.stringify(list[0]));
    }
  }

  function navigateTo(nextPage, product = null) {
    setPage(nextPage);
    if (product) setSelectedProduct(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadMenu() {
    try {
      setLoading(true);
      const data = await fetchPublicMenu();
      setCategories(data.categories || []);
      setProducts(data.products || []);
      if (data.cafe) setCafe(data.cafe);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (vegOnly && !p.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeCategory, vegOnly, searchQuery]);

  const comboProducts = useMemo(
    () => products.filter((p) => p.category === 'Combos' || (p.badge || '').toLowerCase().includes('save')),
    [products]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p._id)),
    [products, wishlist]
  );

  function toggleWishlist(id) {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('cc_wishlist', JSON.stringify(next));
      return next;
    });
  }

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i._id === product._id);
      if (existing) {
        return prev.map((i) => (i._id === product._id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setToastProduct(product);
    setTimeout(() => {
      setToastProduct((curr) => (curr?._id === product._id ? null : curr));
    }, 4000);
  }

  function updateQty(id, qty) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i._id !== id));
    } else {
      setCart((prev) => prev.map((i) => (i._id === id ? { ...i, qty } : i)));
    }
  }

  function removeItem(id) {
    setCart((prev) => prev.filter((i) => i._id !== id));
  }

  async function handlePhoneLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await customerPhoneLogin({ name: loginName, phone: loginPhone });
      localStorage.setItem('cc_customer_token', res.token);
      setCustomer(res.customer);
      loadCustomerOrders(res.customer.phone);
      setLoginOpen(false);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  }

  async function openAutoTrack(orderToTrack = null) {
    const target = orderToTrack || lastOrder || orderHistory[0];
    setTrackOpen(true);
    if (!target) {
      setTrackedOrder(null);
      return;
    }
    setTrackedOrder(target);
    try {
      const fresh = await trackOnlineOrder(target.orderNumber);
      setTrackedOrder(fresh);
      setLastOrder(fresh);
      localStorage.setItem('cc_last_order', JSON.stringify(fresh));
    } catch {
      // keep existing snapshot
    }
  }

  if (invoiceBillNumber) {
    return (
      <DigitalInvoiceView
        billNumber={invoiceBillNumber}
        onBack={() => {
          setInvoiceBillNumber('');
          window.history.pushState({}, '', '/');
        }}
      />
    );
  }

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cafeAddress =
    cafe.address && !cafe.address.includes('Indiranagar')
      ? cafe.address
      : 'SF/285/3C, Kaliamman Kovil Street, 15 Velampalayam Main Rd, Velampalayam, Tiruppur, Tamil Nadu 641652';
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cafeAddress)}`;

  const formatTime12 = (t = '10:00') => {
    const [hh, mm] = t.split(':').map(Number);
    const suffix = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm || 0).padStart(2, '0')} ${suffix}`;
  };
  const openTimeStr = cafe.openingTime || '10:00';
  const closeTimeStr = cafe.closingTime || '23:30';
  const openDays = Array.isArray(cafe.openDays) && cafe.openDays.length > 0
    ? cafe.openDays
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayDayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const [oh, om] = openTimeStr.split(':').map(Number);
  const [ch, cm] = closeTimeStr.split(':').map(Number);
  const isWithinHours = nowMinutes >= oh * 60 + om && nowMinutes <= ch * 60 + cm;
  const isShopOpen =
    cafe.shopStatusOverride === 'open'
      ? true
      : cafe.shopStatusOverride === 'closed'
      ? false
      : openDays.includes(todayDayName) && isWithinHours;

  function renderProductCard(product) {
    const inCart = cart.find((c) => c._id === product._id);
    const isWished = wishlist.includes(product._id);
    const cardStyle = cafe?.cardStyle || 'rounded-bento';

    const shapeClasses = {
      'rounded-bento': 'rounded-3xl',
      'pill-arch': 'rounded-t-[5rem] rounded-b-3xl',
      'sharp-editorial': 'rounded-none border-2',
      'squircle-glass': 'rounded-[2.25rem] p-2.5',
      'horizontal-split': 'rounded-2xl flex-row items-stretch'
    }[cardStyle] || 'rounded-3xl';

    const imgWrapClasses = {
      'rounded-bento': 'h-52',
      'pill-arch': 'h-56 rounded-t-[4.5rem]',
      'sharp-editorial': 'h-52',
      'squircle-glass': 'h-48 rounded-[1.75rem]',
      'horizontal-split': 'w-36 sm:w-44 min-h-[160px] shrink-0 rounded-xl'
    }[cardStyle] || 'h-52';

    return (
      <div
        key={product._id}
        className={`bento-card flex ${cardStyle === 'horizontal-split' ? 'flex-row' : 'flex-col'} justify-between group ${shapeClasses}`}
      >
        <div className={cardStyle === 'horizontal-split' ? 'flex flex-1 min-w-0' : ''}>
          <div
            onClick={() => navigateTo('product', product)}
            className={`relative overflow-hidden cursor-pointer ${imgWrapClasses}`}
          >
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111520] via-transparent to-transparent" />
            {product.badge && (
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-[11px] font-extrabold uppercase tracking-wide shadow">
                {product.badge}
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product._id);
              }}
              className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition ${
                isWished
                  ? 'bg-rose-500 border-rose-400 text-white'
                  : 'bg-black/50 border-white/20 text-white hover:bg-rose-500/80'
              }`}
              title="Add to Wishlist"
            >
              <Heart className={`w-4 h-4 ${isWished ? 'fill-white' : ''}`} />
            </button>
          </div>

          <div onClick={() => navigateTo('product', product)} className="p-5 pb-3 cursor-pointer flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-white leading-snug group-hover:text-amber-300 transition">
                {product.name}
              </h3>
              <span className="font-display font-bold text-lg text-amber-400 whitespace-nowrap">
                ₹{product.price}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          </div>
        </div>

        <div className={`px-5 pb-5 pt-2 flex items-center justify-between ${cardStyle === 'horizontal-split' ? 'flex-col justify-center gap-2 border-l border-white/10' : ''}`}>
          <button
            onClick={() => navigateTo('product', product)}
            className="text-[11px] text-amber-400/90 hover:underline font-semibold whitespace-nowrap"
          >
            Details & Offers →
          </button>

          {inCart ? (
            <div className="inline-flex items-center gap-2 bg-amber-500 text-slate-950 rounded-xl px-2 py-1 font-extrabold text-xs">
              <button onClick={() => updateQty(product._id, inCart.qty - 1)} className="p-1">
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-4 text-center">{inCart.qty}</span>
              <button onClick={() => updateQty(product._id, inCart.qty + 1)} className="p-1">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => addToCart(product)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-slate-950 text-white font-bold text-xs transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add to Cart
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-[#090B10] text-slate-100 grid-bg relative overflow-x-hidden flex flex-col ${theme === 'light' ? 'light-theme' : ''}`}>
      {/* Ambient Background Glows & Flowing Orange Grid Sparks */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-amber-500/15 blur-[130px] animate-pulse-glow" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-orange-600/10 blur-[130px]" />
        <span className="grid-spark-h" style={{ top: '144px', animationDuration: '7.5s', animationDelay: '0s' }} />
        <span className="grid-spark-h" style={{ top: '480px', animationDuration: '10.5s', animationDelay: '3s' }} />
        <span className="grid-spark-v" style={{ left: '192px', animationDuration: '9s', animationDelay: '1.5s' }} />
        <span className="grid-spark-v" style={{ left: '960px', animationDuration: '11.5s', animationDelay: '4.5s' }} />
      </div>

      {/* Top Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B10]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <button onClick={() => navigateTo('home')} className="flex items-center gap-3 group text-left">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition">
              <Flame className="w-5 h-5 fill-slate-950" />
            </div>
            <div>
              <span className="font-display font-bold text-xl tracking-tight text-white block leading-none">
                {cafe.cafeName || 'Cafe Crunch'}
              </span>
              <span className="text-[11px] text-amber-400 font-semibold tracking-wider uppercase">
                Craft Kitchen & Brews
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-2 text-xs font-bold">
            {[
              { id: 'home', label: 'Home' },
              { id: 'menu', label: 'Menu' },
              { id: 'combos', label: 'Combo Packs' },
              { id: 'wishlist', label: `Wishlist (${wishlist.length})` }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`px-4 py-2 rounded-xl transition ${
                  page === item.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/5 hover:text-amber-400'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              onClick={() => openAutoTrack()}
              className="px-4 py-2 rounded-xl text-slate-300 hover:bg-white/5 hover:text-amber-400 transition"
            >
              Track Order
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-amber-400 text-amber-400"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => navigateTo('wishlist')}
              className="relative p-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-rose-400/50 text-slate-200"
              title="Wishlist"
            >
              <Heart className={`w-4 h-4 ${wishlist.length > 0 ? 'text-rose-400 fill-rose-400' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            {customer ? (
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold">
                <button
                  onClick={() => {
                    loadCustomerOrders(customer.phone);
                    navigateTo('profile');
                  }}
                  className="inline-flex items-center gap-1.5 hover:underline"
                  title="Profile & Order History"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{customer.name}</span>
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem('cc_customer_token');
                    setCustomer(null);
                  }}
                  title="Logout"
                  className="hover:text-rose-400"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 hover:border-amber-400 text-xs font-bold text-white"
              >
                <User className="w-3.5 h-3.5 text-amber-400" /> Login
              </button>
            )}

            <button
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm hover:brightness-110 transition shadow-lg shadow-amber-500/20"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-400 text-xs font-extrabold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="lg:hidden flex items-center gap-2 px-4 pb-3 overflow-x-auto text-xs font-bold">
          {[
            { id: 'home', label: 'Home' },
            { id: 'menu', label: 'Menu' },
            { id: 'combos', label: 'Combo Packs' },
            { id: 'wishlist', label: `Wishlist (${wishlist.length})` }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id)}
              className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap ${
                page === item.id ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button onClick={() => openAutoTrack()} className="px-3.5 py-1.5 rounded-xl bg-white/5 text-slate-300 whitespace-nowrap">
            Track Order
          </button>
        </div>
      </header>

      {/* PAGE VIEWS */}
      <main className="flex-1">
        {/* HOME PAGE */}
        {page === 'home' && (
          <>
            <section className="relative pt-8 sm:pt-14 pb-12 sm:pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-5 sm:space-y-6">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[11px] sm:text-xs font-bold tracking-wide">
                    <Sparkles className="w-3.5 h-3.5" /> LIVE KITCHEN • {formatTime12(openTimeStr)} – {formatTime12(closeTimeStr)}
                  </div>

                  <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] text-white">
                    Bite Into Pure{' '}
                    <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                      Crunch.
                    </span>{' '}
                    Brewed To Perfection.
                  </h1>

                  <p className="text-slate-300 text-sm sm:text-lg max-w-xl leading-relaxed">
                    Smash-seared burgers, hand-stretched wood-fired sourdough pizzas, kulhad masala chai & 18-hour cold brews — crafted fresh to order.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
                    <button
                      onClick={() => navigateTo('menu')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm hover:brightness-110 transition shadow-xl shadow-amber-500/25"
                    >
                      Explore & Order <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => navigateTo('combos')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-white/5 border border-white/15 text-white font-semibold text-sm hover:bg-white/10 transition"
                    >
                      <Tag className="w-4 h-4 text-amber-400" /> Combo Packs
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-2 max-w-lg">
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3 sm:p-3.5 text-center sm:text-left">
                      <p className="text-lg sm:text-2xl font-display font-bold text-white">4.9★</p>
                      <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">2,400+ Reviews</p>
                    </div>
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3 sm:p-3.5 text-center sm:text-left">
                      <p className="text-lg sm:text-2xl font-display font-bold text-amber-400">15 Min</p>
                      <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Avg. Fresh Prep</p>
                    </div>
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3 sm:p-3.5 text-center sm:text-left">
                      <p className="text-lg sm:text-2xl font-display font-bold text-emerald-400">COD</p>
                      <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Cash on Delivery</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4 relative">
                  <div onClick={() => navigateTo('menu')} className="bento-card p-2.5 sm:p-3 sm:animate-float cursor-pointer">
                    <img
                      src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80"
                      alt="Signature Smash Burger"
                      className="w-full h-28 sm:h-44 object-cover rounded-xl sm:rounded-2xl"
                    />
                    <div className="p-2 flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-white truncate">Smash Burger</p>
                        <p className="text-[11px] sm:text-xs text-amber-400 font-bold">₹229 • Bestseller</p>
                      </div>
                      <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                    </div>
                  </div>

                  <div onClick={() => navigateTo('menu')} className="bento-card p-2.5 sm:p-3 sm:mt-6 sm:animate-float-slow cursor-pointer">
                    <img
                      src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80"
                      alt="Wood-Fired Pizza"
                      className="w-full h-28 sm:h-44 object-cover rounded-xl sm:rounded-2xl"
                    />
                    <div className="p-2 flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-white truncate">Wood-Fired Pizza</p>
                        <p className="text-[11px] sm:text-xs text-amber-400 font-bold">₹299 • Sourdough</p>
                      </div>
                      <Pizza className="w-4 h-4 text-rose-400 shrink-0" />
                    </div>
                  </div>

                  <div onClick={() => navigateTo('menu')} className="bento-card p-2.5 sm:p-3 cursor-pointer">
                    <img
                      src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80"
                      alt="Hazelnut Espresso"
                      className="w-full h-28 sm:h-36 object-cover rounded-xl sm:rounded-2xl"
                    />
                    <div className="p-2 flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-white truncate">Hazelnut Coffee</p>
                        <p className="text-[11px] sm:text-xs text-amber-400 font-bold">₹159 • Arabica</p>
                      </div>
                      <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                    </div>
                  </div>

                  <div onClick={() => navigateTo('menu')} className="bento-card p-2.5 sm:p-3 sm:-mt-2 cursor-pointer">
                    <img
                      src="https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600&q=80"
                      alt="Kulhad Masala Chai"
                      className="w-full h-28 sm:h-36 object-cover rounded-xl sm:rounded-2xl"
                    />
                    <div className="p-2 flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-white truncate">Kulhad Chai</p>
                        <p className="text-[11px] sm:text-xs text-amber-400 font-bold">₹79 • Assam CTC</p>
                      </div>
                      <CupSoda className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Marquee */}
            <div className="border-y border-white/10 bg-white/[0.02] py-3.5 overflow-hidden">
              <div className="flex whitespace-nowrap animate-marquee text-xs font-extrabold tracking-[0.2em] uppercase text-amber-400/90">
                {Array.from({ length: 4 }).map((_, i) => (
                  <span key={i} className="mx-6">
                    SMASH BURGERS • WOOD-FIRED PIZZAS • KULHAD MASALA CHAI • ARTISAN COLD BREW • COMBO PACKS •
                  </span>
                ))}
              </div>
            </div>

            {/* Dynamic Admin-Customizable Home Sections */}
            {(cafe?.homeSections || [
              { id: 'popular', title: 'Popular Right Now', subtitle: "Chef's top picks", badge: 'Trending', enabled: true, categories: [], productIds: [] }
            ])
              .filter((sec) => sec.enabled !== false)
              .map((sec) => {
                const hasFilter = (sec.productIds?.length || 0) > 0 || (sec.categories?.length || 0) > 0;
                const sectionProducts = hasFilter
                  ? products.filter(
                      (p) =>
                        (sec.productIds || []).includes(p._id) ||
                        (sec.categories || []).includes(p.category)
                    )
                  : products.slice(0, 3);

                if (sectionProducts.length === 0) return null;

                return (
                  <section key={sec.id} className="py-12 px-4 sm:px-6 max-w-7xl mx-auto">
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
                      <div>
                        {sec.badge && (
                          <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-extrabold uppercase tracking-widest text-amber-400">
                            {sec.badge}
                          </span>
                        )}
                        <h2 className="font-display text-3xl font-bold text-white mt-2">{sec.title}</h2>
                        {sec.subtitle && <p className="text-xs text-slate-400 mt-1">{sec.subtitle}</p>}
                      </div>
                      <button
                        onClick={() => navigateTo('menu')}
                        className="text-sm font-bold text-amber-400 hover:underline"
                      >
                        Open Full Menu →
                      </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar">
                      {sectionProducts.map((prod) => (
                        <div key={prod._id} className="min-w-[265px] sm:min-w-[310px] max-w-[320px] snap-start shrink-0">
                          {renderProductCard(prod)}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

            {/* Bento Feature Grid */}
            <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto">
              <div className="grid md:grid-cols-12 gap-5">
                <div className="md:col-span-7 bento-card p-8 flex flex-col justify-between">
                  <ChefHat className="w-10 h-10 text-amber-400 mb-4" />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white">Zero-Freeze Sourdough & Smash Kitchen</h3>
                    <p className="text-slate-400 text-sm mt-2">
                      48-hour fermented dough & fresh cast-iron smash patties prepared the moment you order.
                    </p>
                  </div>
                </div>
                <div className="md:col-span-5 bento-card p-8 flex flex-col justify-between">
                  <Zap className="w-10 h-10 text-emerald-400 mb-4" />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white">Fast Cash on Delivery</h3>
                    <p className="text-slate-400 text-sm mt-2">
                      Save your address once with your phone number and order in 2 clicks.
                    </p>
                  </div>
                </div>
                <div className="md:col-span-12 bento-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      <MapPin className="w-4 h-4" /> Visit Our Cafe • Tiruppur
                    </span>
                    <h3 className="font-display text-2xl font-bold text-white">Find Cafe Crunch on Google Maps</h3>
                    <p className="text-sm text-slate-300 max-w-2xl">{cafeAddress}</p>
                  </div>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm hover:brightness-110 transition whitespace-nowrap shadow-lg shadow-amber-500/20"
                  >
                    <Navigation className="w-4 h-4" /> Navigate via Google Maps
                  </a>
                </div>
              </div>
            </section>

            {/* Public Customer Reviews (Only >= 4.5★) */}
            <section id="reviews" className="py-12 px-4 sm:px-6 max-w-7xl mx-auto">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-amber-400">Verified Ratings</span>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    Loved by Cafe Crunch Guests (4.5★ & 5★)
                  </h2>
                </div>
                <button
                  onClick={() => {
                    setRevSubmitted(false);
                    setReviewOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5"
                >
                  <Star className="w-4 h-4 fill-slate-950" /> Write a Review
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {reviews.map((r) => (
                  <div key={r._id} className="bento-card p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">{r.customerName}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-extrabold">
                        {r.rating} ★
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">"{r.comment}"</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* MENU PAGE */}
        {page === 'menu' && (
          <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">Cafe Crunch Menu</span>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">All Dishes & Brews</h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search burger, pizza, chai..."
                    className="pl-10 pr-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-amber-400 w-64"
                  />
                </div>
                <button
                  onClick={() => setVegOnly((v) => !v)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
                    vegOnly
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  ● Pure Veg Only
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-4 mb-8">
              <button
                onClick={() => setActiveCategory('All')}
                className={`px-5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap border ${
                  activeCategory === 'All' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white/5 text-slate-300 border-white/10'
                }`}
              >
                All Items ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => setActiveCategory(cat.name)}
                  className={`px-5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap border ${
                    activeCategory === cat.name ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 rounded-3xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map(renderProductCard)}
              </div>
            )}
          </section>
        )}

        {/* COMBO PACKS PAGE */}
        {page === 'combos' && (
          <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto space-y-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400">Value Bundles</span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
                Cafe Crunch Combo Packs
              </h1>
              <p className="text-sm text-slate-400 mt-2">
                Save more when you bundle your favorite burgers, pizzas, and brews together.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {comboProducts.map(renderProductCard)}
            </div>
          </section>
        )}

        {/* WISHLIST PAGE */}
        {page === 'wishlist' && (
          <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto space-y-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-rose-400">Your Favorites</span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
                Saved Wishlist ({wishlistProducts.length})
              </h1>
            </div>

            {wishlistProducts.length === 0 ? (
              <div className="bento-card p-12 text-center space-y-4">
                <Heart className="w-12 h-12 text-rose-400/50 mx-auto" />
                <p className="text-slate-300 font-semibold">No favorites saved yet.</p>
                <button
                  onClick={() => navigateTo('menu')}
                  className="px-6 py-3 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-xs"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistProducts.map(renderProductCard)}
              </div>
            )}
          </section>
        )}

        {/* PRODUCT DETAIL PAGE */}
        {page === 'product' && (
          <ProductDetailView
            product={selectedProduct}
            allProducts={products}
            cart={cart}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            onAddToCart={addToCart}
            onUpdateQty={updateQty}
            onSelectProduct={(prod) => navigateTo('product', prod)}
            onBack={() => navigateTo('menu')}
          />
        )}

        {/* PROFILE & ORDER HISTORY PAGE */}
        {page === 'profile' && (
          <section className="py-12 px-4 sm:px-6 max-w-5xl mx-auto space-y-8">
            <div className="bento-card p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">Customer Profile</span>
                <h1 className="font-display text-3xl font-bold text-white mt-1">{customer?.name || 'Guest'}</h1>
                <p className="text-xs text-slate-400 mt-1">
                  📞 {customer?.phone} {customer?.address ? `• 📍 ${customer.address}` : ''}
                </p>
              </div>
              <button
                onClick={() => navigateTo('menu')}
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
              >
                Order More Food
              </button>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-amber-400" /> Past Order History ({orderHistory.length})
              </h2>
              {orderHistory.length === 0 ? (
                <div className="bento-card p-10 text-center text-slate-400 text-sm">
                  No past orders yet. Place your first Cash on Delivery order from the Menu!
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {orderHistory.map((ord) => (
                    <div key={ord._id} className="bento-card p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-extrabold text-amber-400 text-sm">{ord.orderNumber}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[11px] font-bold uppercase">
                          {ord.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{new Date(ord.createdAt).toLocaleString('en-IN')}</p>
                      <div className="space-y-1 text-xs border-t border-white/10 pt-2">
                        {(ord.items || []).map((i, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{i.name} × {i.qty}</span>
                            <span className="font-semibold">₹{i.total}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <span className="font-extrabold text-sm text-white">Total (COD): ₹{ord.grandTotal}</span>
                        <button
                          onClick={() => openAutoTrack(ord)}
                          className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold transition"
                        >
                          Track Status
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#07090E] py-12 px-4 sm:px-6 mt-12">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
              <Flame className="w-5 h-5 text-amber-400" /> {cafe.cafeName || 'Cafe Crunch'}
            </div>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">{cafe.tagline}</p>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <p className="font-bold text-white uppercase tracking-wider">Visit Us</p>
            <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" /> {cafeAddress}</p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-amber-400" /> {cafe.phone}</p>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-amber-400 hover:underline font-bold pt-1"
            >
              <Navigation className="w-3.5 h-3.5" /> Get Google Maps Directions →
            </a>
          </div>
          <div className="space-y-2 text-xs text-slate-400 sm:text-right">
            <p className="font-bold text-white uppercase tracking-wider">Store Status & Reviews</p>
            <p className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-extrabold text-[11px] ${
              isShopOpen ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {isShopOpen
                ? `● OPEN NOW (${formatTime12(openTimeStr)} – ${formatTime12(closeTimeStr)})`
                : `● CLOSED NOW (${openDays.includes(todayDayName) ? `Opens ${formatTime12(openTimeStr)}` : `Closed on ${todayDayName}`})`}
            </p>
            <div>
              <button
                onClick={() => {
                  setRevSubmitted(false);
                  setReviewOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-amber-400 hover:underline font-bold"
              >
                <Star className="w-3.5 h-3.5 fill-amber-400" /> Reviews & Feedback →
              </button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-white/10 text-center text-xs text-slate-500 font-semibold">
          © {new Date().getFullYear()} Cafe Crunch • Developed by <span className="text-amber-400 font-bold">INMY</span>
        </div>
      </footer>

      {/* Bottom Add-to-Cart Toast Bar */}
      {toastProduct && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-[#111520] border border-amber-500/50 rounded-2xl p-3.5 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src={toastProduct.image} alt={toastProduct.name} className="w-11 h-11 rounded-xl object-cover" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Added to Cart!
              </p>
              <p className="text-xs text-white font-semibold truncate">{toastProduct.name}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setToastProduct(null);
              setCartOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs whitespace-nowrap"
          >
            View Cart ({cartCount})
          </button>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        updateQty={updateQty}
        removeItem={removeItem}
        clearCart={() => setCart([])}
        onOrderSuccess={(order) => {
          setLastOrder(order);
          localStorage.setItem('cc_last_order', JSON.stringify(order));
          setOrderHistory((prev) => [order, ...prev]);
        }}
        onOpenTrack={(order) => openAutoTrack(order)}
        customer={customer}
        onCustomerChange={setCustomer}
      />

      {/* Simple Name + Phone Login Modal (Outside Cart) */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#111520] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white">Customer Login</h3>
              <button onClick={() => setLoginOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Enter your Name & Phone Number to sign in and auto-load your saved delivery address.
            </p>
            <form onSubmit={handlePhoneLogin} className="space-y-3">
              <input
                required
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="Your Name *"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
              />
              <input
                required
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                placeholder="Phone Number *"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
              />
              {loginError && <p className="text-xs text-rose-400">{loginError}</p>}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-sm"
              >
                {loginLoading ? 'Signing In...' : 'Continue with Phone'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#111520] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white">Rate Cafe Crunch</h3>
              <button onClick={() => setReviewOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>
            {revSubmitted ? (
              <div className="text-center py-6 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="font-bold text-white">Thank you for your review!</p>
                <p className="text-xs text-slate-400">Your feedback helps us serve you better.</p>
                <button onClick={() => setReviewOpen(false)} className="mt-2 px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs">
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await submitPublicReview({
                    customerName: revName || customer?.name || 'Guest',
                    customerPhone: customer?.phone || '',
                    billNumber: reviewBillNo,
                    rating: revRating,
                    comment: revComment
                  });
                  setRevSubmitted(true);
                  setRevComment('');
                  fetchPublicReviews().then(setReviews);
                }}
                className="space-y-3"
              >
                <input
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
                />
                {reviewBillNo && (
                  <p className="text-xs text-amber-400 font-mono">Bill: {reviewBillNo}</p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-semibold">Rating:</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 4.5, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRevRating(val)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          revRating === val ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white/5 text-slate-300 border-white/10'
                        }`}
                      >
                        {val}★
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  required
                  rows="3"
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Tell us about your food & experience..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
                />
                <button className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-sm">
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Auto Track Order Modal (No manual ID entry) */}
      {trackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#111520] border border-white/15 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white">Live Order Tracker</h3>
              <button onClick={() => setTrackOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!trackedOrder ? (
              <div className="text-center py-8 text-slate-400 text-sm space-y-3">
                <Clock className="w-10 h-10 text-amber-400/60 mx-auto" />
                <p>No active order found yet. Place an order from the Menu to track it live here!</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-white/5 p-3.5 rounded-2xl border border-white/10">
                  <div>
                    <p className="text-[11px] text-slate-400">Active Order</p>
                    <p className="font-mono font-extrabold text-amber-400 text-base">{trackedOrder.orderNumber}</p>
                  </div>
                  <button
                    onClick={() => openAutoTrack(trackedOrder)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/15"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>

                {/* Stage Progress Stepper */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-400 uppercase">Current Stage</p>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {['pending', 'accepted', 'preparing', 'ready', 'completed'].map((st, idx) => {
                      const stages = ['pending', 'accepted', 'preparing', 'ready', 'completed'];
                      const activeIdx = stages.indexOf(trackedOrder.status);
                      const done = idx <= activeIdx;
                      return (
                        <div key={st} className="space-y-1">
                          <div className={`h-2 rounded-full ${done ? 'bg-amber-500' : 'bg-white/10'}`} />
                          <p className={`text-[10px] font-bold uppercase ${done ? 'text-amber-400' : 'text-slate-500'}`}>
                            {st}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Order Items */}
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2 text-xs">
                  {(trackedOrder.items || []).map((i, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{i.name} × {i.qty}</span>
                      <span className="font-semibold">₹{i.total}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 border-t border-white/10 font-extrabold text-sm text-white">
                    <span>Total (COD)</span>
                    <span className="text-amber-400">₹{trackedOrder.grandTotal}</span>
                  </div>
                </div>

                {customer && (
                  <button
                    onClick={() => {
                      setTrackOpen(false);
                      loadCustomerOrders(customer.phone);
                      navigateTo('profile');
                    }}
                    className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold"
                  >
                    View Full Order History in Profile →
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
