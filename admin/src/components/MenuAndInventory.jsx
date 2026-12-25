import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Package, AlertTriangle, Edit3, Upload, Images, Search, X } from 'lucide-react';
import { apiFetch } from '../api';
import { FOOD_IMAGE_LIBRARY } from '../data/foodImageLibrary';

export function MenuManagement({ products, categories, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '', description: '', category: 'Burgers', price: '', gstRate: 5,
    barcode: '', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    stock: 50, isVeg: true, available: true, featuredOnSite: true, badge: ''
  });
  const [newCategory, setNewCategory] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libTab, setLibTab] = useState('builtin'); // 'builtin' | 'store'
  const [libCategory, setLibCategory] = useState('All');
  const [libSearch, setLibSearch] = useState('');
  const [libSize, setLibSize] = useState('large'); // 'large' | 'compact'

  const storeImages = useMemo(() => {
    const seen = new Set();
    return products
      .filter((p) => p.image && !seen.has(p.image) && seen.add(p.image))
      .map((p) => ({ name: p.name, category: p.category, url: p.image }));
  }, [products]);

  const libCategories = ['All', ...new Set(FOOD_IMAGE_LIBRARY.map((i) => i.category))];

  const filteredLibrary = useMemo(() => {
    const source = libTab === 'store' ? storeImages : FOOD_IMAGE_LIBRARY;
    return source.filter((item) => {
      if (libTab === 'builtin' && libCategory !== 'All' && item.category !== libCategory) return false;
      if (libSearch.trim()) {
        const q = libSearch.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [libTab, libCategory, libSearch, storeImages]);

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await apiFetch('/upload-image', {
            method: 'POST',
            body: JSON.stringify({
              filename: file.name,
              contentType: file.type,
              base64: reader.result
            })
          });
          setForm((prev) => ({ ...prev, image: res.url }));
        } catch (err) {
          alert(`Upload failed: ${err.message}`);
        } finally {
          setUploadingImg(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingImg(false);
    }
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/products/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await apiFetch('/products', { method: 'POST', body: JSON.stringify(form) });
    }
    setShowForm(false);
    setEditingId(null);
    onRefresh();
  }

  function startEdit(p) {
    setForm({
      name: p.name, description: p.description || '', category: p.category,
      price: p.price, gstRate: p.gstRate ?? 5, barcode: p.barcode || '',
      image: p.image || '', stock: p.stock ?? 50, isVeg: p.isVeg,
      available: p.available, featuredOnSite: p.featuredOnSite ?? true, badge: p.badge || ''
    });
    setEditingId(p._id);
    setShowForm(true);
  }

  async function handleDelete(id) {
    if (!confirm('Delete this product?')) return;
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await apiFetch('/categories', { method: 'POST', body: JSON.stringify({ name: newCategory.trim() }) });
    setNewCategory('');
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Menu Management</h2>
          <p className="text-xs text-slate-400">Products added here automatically display on the Cafe Crunch website & POS.</p>
        </div>
        <div className="flex items-center gap-2">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category..."
              className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs"
            />
            <button className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/15">
              + Category
            </button>
          </form>
          <button
            onClick={() => {
              setEditingId(null);
              setForm({
                name: '', description: '', category: categories[0]?.name || 'Burgers', price: '',
                gstRate: 5, barcode: '', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
                stock: 50, isVeg: true, available: true, featuredOnSite: true, badge: ''
              });
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSaveProduct} className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product Name *" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10">
            {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select>
          <input required type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price (₹) *" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="Barcode (e.g. CC1005)" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="Opening Stock" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="Badge (e.g. Bestseller)" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
            {form.image && (
              <img src={form.image} alt="Preview" className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0" />
            )}
            <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL" className="flex-1 min-w-[160px] px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
            <button
              type="button"
              onClick={() => setLibraryOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Images className="w-3.5 h-3.5" /> Food Library (Free)
            </button>
            <label className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              {uploadingImg ? 'Uploading...' : 'Custom Upload'}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10" />
          <div className="flex items-center gap-4 col-span-full">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} /> Pure Veg</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} /> Available</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.featuredOnSite} onChange={(e) => setForm({ ...form, featuredOnSite: e.target.checked })} /> Show on Website</label>
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl bg-white/5">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save Product</button>
            </div>
          </div>
        </form>
      )}

      {/* Pre-defined Food & Store Image Library Picker Modal */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4">
          <div className="w-full max-w-6xl bg-slate-900 border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-slate-950">
              <div>
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <Images className="w-5 h-5 text-amber-400" /> Pre-defined Food Image Library ({FOOD_IMAGE_LIBRARY.length} Photos)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Pick any Biryani, Pizza, Burger, Crispy Chicken, Beef, Tea/Coffee, or Combo photo for free — zero S3 cost.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex bg-slate-900 border border-white/10 rounded-xl p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setLibSize('large')}
                    className={`px-3 py-1 rounded-lg font-bold ${libSize === 'large' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}`}
                  >
                    Large View
                  </button>
                  <button
                    type="button"
                    onClick={() => setLibSize('compact')}
                    className={`px-3 py-1 rounded-lg font-bold ${libSize === 'compact' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}`}
                  >
                    Compact
                  </button>
                </div>
                <button onClick={() => setLibraryOpen(false)} className="p-2 rounded-xl hover:bg-white/10 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 border-b border-white/10 space-y-3 bg-slate-900/90">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setLibTab('builtin')}
                    className={`px-3.5 py-2 rounded-xl font-bold ${
                      libTab === 'builtin' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-300 border border-white/10'
                    }`}
                  >
                    Full Food Library ({FOOD_IMAGE_LIBRARY.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLibTab('store')}
                    className={`px-3.5 py-2 rounded-xl font-bold ${
                      libTab === 'store' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-300 border border-white/10'
                    }`}
                  >
                    Already in My Store ({storeImages.length})
                  </button>
                </div>

                <div className="relative flex-1 sm:flex-none">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={libSearch}
                    onChange={(e) => setLibSearch(e.target.value)}
                    placeholder="Search biryani, lemon tea, crispy chicken, beef..."
                    className="pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs w-full sm:w-72 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {libTab === 'builtin' && (
                <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
                  {libCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLibCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap ${
                        libCategory === cat ? 'bg-white/20 text-amber-300 border border-amber-400/50' : 'bg-slate-950 text-slate-400 border border-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
              <div
                className={`grid gap-2.5 ${
                  libSize === 'large'
                    ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
                }`}
              >
                {filteredLibrary.map((item, idx) => (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, image: item.url }));
                      setLibraryOpen(false);
                    }}
                    className="w-full min-w-0 text-left bg-slate-950 border border-white/15 hover:border-amber-400 rounded-xl overflow-hidden transition group flex flex-col items-stretch shadow-sm hover:shadow-md"
                  >
                    <div className="w-full aspect-square shrink-0 overflow-hidden bg-slate-800">
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover block group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <div className="p-2 w-full min-w-0">
                      <p className="font-bold text-[11px] text-white line-clamp-1">{item.name}</p>
                      <p className="text-[9px] text-amber-400/90 font-semibold truncate">{item.category}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((p) => (
          <div key={p._id} className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <img src={p.image} alt={p.name} className="w-full h-36 object-cover" />
              <div className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-sm text-white">{p.name}</h3>
                  <span className="text-amber-400 font-extrabold text-sm">₹{p.price}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{p.category} • {p.barcode}</p>
              </div>
            </div>
            <div className="px-4 pb-4 flex items-center justify-between text-xs border-t border-white/5 pt-3">
              <span className={p.available ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {p.available ? '● Live' : '○ Hidden'}
              </span>
              <div className="flex gap-2">
                <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-sky-300"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => handleDelete(p._id)} className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InventoryModule({ products, onRefresh }) {
  async function adjustStock(product, delta) {
    const next = Math.max(0, (product.stock || 0) + delta);
    await apiFetch(`/products/${product._id}`, {
      method: 'PUT',
      body: JSON.stringify({ stock: next, available: next > 0 ? product.available : false })
    });
    onRefresh();
  }

  async function toggleAvailability(product) {
    await apiFetch(`/products/${product._id}`, {
      method: 'PUT',
      body: JSON.stringify({ available: !product.available })
    });
    onRefresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Package className="w-5 h-5 text-amber-400" /> Inventory & Stock Tracking
        </h2>
        <p className="text-xs text-slate-400">Real-time stock levels auto-updated by POS billing & Purchases inward.</p>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-950 text-slate-400 uppercase">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Barcode</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {products.map((p) => {
              const isLow = (p.stock || 0) <= (p.lowStockThreshold || 10);
              return (
                <tr key={p._id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-bold text-white">{p.name}</td>
                  <td className="p-4 text-slate-400">{p.category}</td>
                  <td className="p-4 font-mono">{p.barcode}</td>
                  <td className="p-4 font-extrabold">
                    <span className={isLow ? 'text-rose-400 inline-flex items-center gap-1' : 'text-emerald-400'}>
                      {isLow && <AlertTriangle className="w-3.5 h-3.5" />} {p.stock}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => toggleAvailability(p)}
                      className={`px-2.5 py-1 rounded-full font-bold ${
                        p.available ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {p.available ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    <button onClick={() => adjustStock(p, -1)} className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 font-bold">-1</button>
                    <button onClick={() => adjustStock(p, 5)} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold">+5</button>
                    <button onClick={() => adjustStock(p, 20)} className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold">+20</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
