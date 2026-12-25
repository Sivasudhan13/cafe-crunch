import React, { useEffect, useState } from 'react';
import { Palette, LayoutGrid, Plus, Trash2, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { apiFetch } from '../api';

const DEFAULT_SECTIONS = [
  { id: 'popular', title: 'Popular Right Now', subtitle: "Chef's top picks loved by Cafe Crunch regulars", badge: 'Trending', enabled: true, categories: [], productIds: [] },
  { id: 'deal-of-day', title: 'Deal of the Day', subtitle: 'Unbeatable daily value bundles & combos', badge: 'Deal of the Day', enabled: true, categories: ['Combos', 'Burgers'], productIds: [] },
  { id: 'special-offers', title: 'Special Offers', subtitle: 'Handpicked offers on wood-fired pizzas & sides', badge: 'Special Offer', enabled: true, categories: ['Pizzas', 'Sides & Fries'], productIds: [] },
  { id: 'special-of-day', title: 'Special of the Day', subtitle: "Today's signature kitchen creations", badge: 'Special of the Day', enabled: true, categories: ['Burgers', 'Pizzas'], productIds: [] },
  { id: 'burger-specials', title: 'Burger Specials', subtitle: 'Cast-iron smash patties & crispy paneer crunch', badge: 'Burger Special', enabled: true, categories: ['Burgers'], productIds: [] },
  { id: 'tea-coffee-specials', title: 'Tea & Coffee Specials', subtitle: 'Kulhad masala chai & 18-hour artisan cold brews', badge: 'Tea & Brews', enabled: true, categories: ['Tea & Chai', 'Coffee'], productIds: [] }
];

const CARD_SHAPES = [
  {
    id: 'rounded-bento',
    name: 'Modern Bento',
    desc: 'Rounded 3xl glass cards with full-bleed top photo',
    previewClass: 'rounded-3xl'
  },
  {
    id: 'pill-arch',
    name: 'Arch & Pill',
    desc: 'Arched dome image top with rounded bottom',
    previewClass: 'rounded-t-full rounded-b-2xl'
  },
  {
    id: 'sharp-editorial',
    name: 'Sharp Editorial',
    desc: 'Crisp architectural corners with bold border',
    previewClass: 'rounded-none border-2'
  },
  {
    id: 'squircle-glass',
    name: 'Soft Squircle',
    desc: 'Extra-soft 2.25rem corners with inset image padding',
    previewClass: 'rounded-[2rem]'
  },
  {
    id: 'horizontal-split',
    name: 'Horizontal Split',
    desc: 'Side-by-side image & quick-add details',
    previewClass: 'rounded-2xl flex-row'
  }
];

export default function SiteCustomizer({ settings, categories = [], products = [], onRefresh }) {
  const [cardStyle, setCardStyle] = useState(settings?.cardStyle || 'rounded-bento');
  const [sections, setSections] = useState(() =>
    Array.isArray(settings?.homeSections) && settings.homeSections.length > 0
      ? settings.homeSections
      : DEFAULT_SECTIONS
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings?.cardStyle) setCardStyle(settings.cardStyle);
    if (Array.isArray(settings?.homeSections) && settings.homeSections.length > 0) {
      setSections(settings.homeSections);
    }
  }, [settings]);

  function addSection() {
    setSections((prev) => [
      ...prev,
      {
        id: `sec-${Date.now()}`,
        title: 'New Special Section',
        subtitle: 'Freshly curated items from Cafe Crunch',
        badge: 'Special',
        enabled: true,
        categories: [],
        productIds: []
      }
    ]);
  }

  function updateSection(idx, patch) {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function toggleCategory(idx, catName) {
    const sec = sections[idx];
    const curr = sec.categories || [];
    const next = curr.includes(catName) ? curr.filter((c) => c !== catName) : [...curr, catName];
    updateSection(idx, { categories: next });
  }

  function toggleProduct(idx, prodId) {
    const sec = sections[idx];
    const curr = sec.productIds || [];
    const next = curr.includes(prodId) ? curr.filter((id) => id !== prodId) : [...curr, prodId];
    updateSection(idx, { productIds: next });
  }

  function removeSection(idx) {
    setSections((prev) => prev.filter((_, i) => i !== idx));
  }

  async function saveCustomizations() {
    setSaving(true);
    try {
      await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify({ cardStyle, homeSections: sections })
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      if (onRefresh) onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-400" /> Website Sections & Card Design Customizer
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Customize Home Page promo sections (Deal of the Day, Special Offers, Burger/Tea Specials) & product card shapes.
          </p>
        </div>
        <button
          onClick={saveCustomizations}
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs inline-flex items-center gap-2 hover:bg-amber-400"
        >
          {saved ? <><CheckCircle2 className="w-4 h-4" /> Saved to Website!</> : saving ? 'Saving...' : 'Save Website Changes'}
        </button>
      </div>

      {/* 1. Card Design / Shape Picker */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-sm text-white">1. Choose Product Card Shape & Design</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CARD_SHAPES.map((shape) => {
            const active = cardStyle === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => setCardStyle(shape.id)}
                className={`text-left p-3.5 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/30'
                    : 'bg-slate-950 border-white/10 hover:border-white/25'
                }`}
              >
                {/* Mini Visual Shape Preview */}
                <div className={`w-full h-20 bg-slate-800 border border-white/15 overflow-hidden flex ${shape.id === 'horizontal-split' ? 'flex-row items-center p-1.5 gap-2' : 'flex-col'} ${shape.previewClass}`}>
                  <div className={`${shape.id === 'horizontal-split' ? 'w-12 h-full rounded-xl' : 'w-full h-11'} bg-gradient-to-br from-amber-400/60 to-orange-500/60`} />
                  <div className="p-1.5 space-y-1 flex-1">
                    <div className="h-2 w-3/4 rounded bg-white/40" />
                    <div className="h-1.5 w-1/2 rounded bg-amber-400/70" />
                  </div>
                </div>
                <div>
                  <p className="font-bold text-xs text-white">{shape.name}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{shape.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Home Page Sections Manager */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-amber-400" /> 2. Home Page Showcase Sections ({sections.length})
          </h3>
          <button
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => updateSection(idx, { enabled: !sec.enabled })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold ${
                    sec.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {sec.enabled ? 'Visible on Home' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => removeSection(idx)}
                  className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  value={sec.title}
                  onChange={(e) => updateSection(idx, { title: e.target.value })}
                  placeholder="Section Title"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-bold"
                />
                <input
                  value={sec.badge || ''}
                  onChange={(e) => updateSection(idx, { badge: e.target.value })}
                  placeholder="Badge"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10"
                />
                <input
                  value={sec.subtitle || ''}
                  onChange={(e) => updateSection(idx, { subtitle: e.target.value })}
                  placeholder="Subtitle"
                  className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-950 border border-white/10"
                />
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-400 mb-1.5">Show Categories in this Section:</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const checked = (sec.categories || []).includes(cat.name);
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => toggleCategory(idx, cat.name)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                          checked ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-950 text-slate-300 border-white/10'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-400 mb-1.5">Or Pin Specific Products:</p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {products.map((p) => {
                    const checked = (sec.productIds || []).includes(p._id);
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => toggleProduct(idx, p._id)}
                        className={`px-2 py-1 rounded-md border text-[10px] ${
                          checked ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold' : 'bg-slate-950 text-slate-400 border-white/10'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
