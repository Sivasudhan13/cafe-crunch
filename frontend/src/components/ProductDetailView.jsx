import React from 'react';
import {
  ArrowLeft, Heart, Plus, Minus, ShoppingBag, Sparkles, Tag, ShieldCheck, Clock
} from 'lucide-react';

export default function ProductDetailView({
  product,
  allProducts,
  cart,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onUpdateQty,
  onSelectProduct,
  onBack
}) {
  if (!product) return null;

  const inCart = cart.find((c) => c._id === product._id);
  const isWished = wishlist.includes(product._id);

  // Similar products: same category first, then others
  const similarProducts = allProducts
    .filter((p) => p._id !== product._id && p.category === product.category)
    .concat(allProducts.filter((p) => p._id !== product._id && p.category !== product.category))
    .slice(0, 3);

  // Pairing / Combo Savings suggestion
  const pairingCategory = ['Burgers', 'Pizzas'].includes(product.category)
    ? ['Coffee', 'Tea & Chai', 'Sides & Fries']
    : ['Burgers', 'Pizzas'];
  const pairingItem =
    allProducts.find((p) => p._id !== product._id && pairingCategory.includes(p.category)) ||
    allProducts.find((p) => p._id !== product._id);

  const pairCombinedPrice = pairingItem ? product.price + pairingItem.price : product.price;
  const pairSavings = pairingItem ? Math.round(pairCombinedPrice * 0.12) : 0;
  const pairOfferPrice = pairCombinedPrice - pairSavings;

  function handleAddPair() {
    onAddToCart(product);
    if (pairingItem) onAddToCart(pairingItem);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-400 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </button>

      {/* Main Product Showcase */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bento-card p-3">
          <div className="relative rounded-2xl overflow-hidden h-[340px] sm:h-[420px]">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
            {product.badge && (
              <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold uppercase">
                {product.badge}
              </span>
            )}
            <button
              onClick={() => onToggleWishlist(product._id)}
              className={`absolute top-4 right-4 p-3 rounded-full backdrop-blur-md border transition ${
                isWished
                  ? 'bg-rose-500 border-rose-400 text-white'
                  : 'bg-black/50 border-white/20 text-white hover:bg-rose-500/80'
              }`}
              title="Add to Wishlist"
            >
              <Heart className={`w-5 h-5 ${isWished ? 'fill-white' : ''}`} />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase">
              {product.category}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                product.isVeg
                  ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-400/50 text-rose-300'
              }`}
            >
              {product.isVeg ? '● PURE VEG' : '▲ NON-VEG'}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
            {product.name}
          </h1>

          <p className="text-slate-300 text-base leading-relaxed">
            {product.description || 'Crafted fresh to order in the Cafe Crunch kitchen with premium ingredients.'}
          </p>

          <div className="flex items-baseline gap-3">
            <span className="font-display text-4xl font-extrabold text-amber-400">₹{product.price}</span>
            <span className="text-xs text-slate-400">+ 5% GST • {product.stock} in stock</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            {inCart ? (
              <div className="inline-flex items-center gap-4 bg-amber-500 text-slate-950 rounded-2xl px-4 py-3 font-extrabold">
                <button onClick={() => onUpdateQty(product._id, inCart.qty - 1)} className="p-1">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-base">{inCart.qty} in Bag</span>
                <button onClick={() => onUpdateQty(product._id, inCart.qty + 1)} className="p-1">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onAddToCart(product)}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm hover:brightness-110 transition shadow-xl shadow-amber-500/20"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </button>
            )}

            <button
              onClick={() => onToggleWishlist(product._id)}
              className={`inline-flex items-center gap-2 px-6 py-4 rounded-2xl border font-bold text-sm transition ${
                isWished
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                  : 'bg-white/5 border-white/15 text-slate-200 hover:border-white/30'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWished ? 'fill-rose-400 text-rose-400' : ''}`} />
              {isWished ? 'Saved in Wishlist' : 'Save to Wishlist'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-400">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-400" /> Freshly prepared in 12–15 mins
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Cash on Delivery Available
            </div>
          </div>

          {/* Combo Savings / Pairing Suggestion */}
          {pairingItem && (
            <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-orange-500/5 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  <Tag className="w-4 h-4" /> Combo Offer • Save ₹{pairSavings} When Bought Together!
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                  12% OFF
                </span>
              </div>

              <div className="flex items-center gap-4">
                <img src={pairingItem.image} alt={pairingItem.name} className="w-16 h-16 rounded-2xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-400">Pair with:</p>
                  <p className="font-bold text-sm text-white truncate">{pairingItem.name}</p>
                  <p className="text-xs mt-0.5">
                    <span className="line-through text-slate-500 mr-2">₹{pairCombinedPrice}</span>
                    <span className="text-amber-400 font-extrabold">₹{pairOfferPrice}</span>
                    <span className="text-emerald-400 ml-1.5 font-semibold">(Save ₹{pairSavings})</span>
                  </p>
                </div>
                <button
                  onClick={handleAddPair}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs whitespace-nowrap hover:bg-amber-400 transition"
                >
                  Add Both
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Similar Products Section */}
      {similarProducts.length > 0 && (
        <div className="space-y-6 pt-6 border-t border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white">Similar Products You May Love</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similarProducts.map((item) => (
              <div
                key={item._id}
                onClick={() => onSelectProduct(item)}
                className="bento-card cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-white text-base">{item.name}</h3>
                      <span className="font-bold text-amber-400">₹{item.price}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 flex justify-between items-center text-xs">
                  <span className="text-slate-500">{item.category}</span>
                  <span className="text-amber-400 font-bold group-hover:underline">View Details →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
