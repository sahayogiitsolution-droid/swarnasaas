import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { Product } from '../../types';
import { ProductZoomLightbox } from './ProductZoomLightbox';
import { CustomerBagModal } from './CustomerBagModal';
import { 
  Award, Search, Sparkles, MessageCircle, 
  ShoppingBag, ShieldAlert, Lock, ArrowRight, Phone, MapPin, Store
} from 'lucide-react';
import { sanitizeDigits, sanitizeSafeUrl } from '../../utils/securityGuard';

export const CustomerFrontPage: React.FC = () => {
  const { 
    activeTenant, bullionRates, products, tenantCategories, lang, 
    openAdminLogin, customerBag, addToCustomerBag, removeFromCustomerBag, clearCustomerBag 
  } = useStore();
  const t = translations[lang];

  const rates = bullionRates[activeTenant.id] || { gold24k: 7450, gold22k: 6850, gold18k: 5650, gold9kt: 3100, silver999: 92.5 };
  
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPurity, setSelectedPurity] = useState<string>('All');
  const [selectedBudget, setSelectedBudget] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeLightboxProduct, setActiveLightboxProduct] = useState<Product | null>(null);
  const [showBagModal, setShowBagModal] = useState<boolean>(false);

  // Subscription Renewal Lock screen check
  if (activeTenant.status === 'paused') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-[#FAF7F2]">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 text-center shadow-xl border border-rose-200">
          <div className="bg-rose-100 text-rose-600 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.subscriptionLocked}</h2>
          <p className="text-slate-600 text-sm mb-6">
            {activeTenant.name}'s SaaS subscription plan requires renewal. {t.renewNow}
          </p>
          <div className="bg-slate-50 p-4 rounded-2xl mb-6 text-xs text-slate-500 font-mono">
            Support Helpline: +91 98000 11223 • support@swarnacloud.in
          </div>
          <button
            onClick={() => openAdminLogin('super_admin')}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold text-sm shadow transition flex items-center justify-center gap-2"
          >
            <span>Super Admin Login</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const customCategories = tenantCategories[activeTenant.id] || [
    'Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'
  ];
  const categories = ['All', ...customCategories];

  const purities = ['All', '24K', '22K', '18K', '9KT', 'Silver 999'];
  const budgets = ['All', 'Under ₹15,000', 'Under ₹30,000', '₹30,000–₹1,00,000', 'Bridal ₹1L+'];

  // Filter products for active tenant
  const tenantProducts = products.filter(p => p.tenantId === activeTenant.id);

  const filteredProducts = tenantProducts.filter(p => {
    // Category filter
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    // Purity filter
    if (selectedPurity !== 'All' && p.purity !== selectedPurity) return false;
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchSku = p.sku.toLowerCase().includes(q);
      const matchHuid = p.huid.toLowerCase().includes(q);
      const matchCat = p.category.toLowerCase().includes(q);
      if (!matchSku && !matchHuid && !matchCat) return false;
    }
    // Budget filter calculation
    let ratePerGram = rates.gold22k;
    if (p.purity === '24K') ratePerGram = rates.gold24k;
    else if (p.purity === '18K') ratePerGram = rates.gold18k;
    else if (p.purity === '9KT') ratePerGram = rates.gold9kt;
    else if (p.purity === 'Silver 999') ratePerGram = rates.silver999;

    const goldVal = p.netWeight * ratePerGram;
    const mc =
      p.makingChargeType === 'none'
        ? 0
        : p.makingChargeType === 'percent'
        ? (goldVal * p.makingChargeValue) / 100
        : p.netWeight * p.makingChargeValue;
    const approxPrice =
      p.pricingMode === 'fixed_price'
        ? Math.round(((p.fixedPrice || 0) + p.stoneCharges) * 1.03)
        : Math.round((goldVal + mc + p.stoneCharges) * 1.03);
    if (selectedBudget === 'Under ₹15,000' && approxPrice >= 15000) return false;
    if (selectedBudget === 'Under ₹30,000' && approxPrice >= 30000) return false;
    if (selectedBudget === '₹30,000–₹1,00,000' && (approxPrice < 30000 || approxPrice > 100000)) return false;
    if (selectedBudget === 'Bridal ₹1L+' && approxPrice < 100000) return false;

    return true;
  });

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-slate-900 pb-16">
      
      {/* Shop Header & Live Bullion Ticker */}
      <div className="bg-slate-900 text-slate-100 border-b border-amber-600/30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          
          {/* Logo & Name */}
          <div className="flex items-center gap-3 min-w-0">
            {(() => {
              const safeLogo = sanitizeSafeUrl(activeTenant.logo, { allowDataImage: true });
              return safeLogo ? (
                <img 
                  src={safeLogo} 
                  alt={activeTenant.name} 
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-amber-500 shadow-md shrink-0"
                />
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-600/25 border-2 border-amber-500 flex items-center justify-center text-amber-300 shadow-md shrink-0">
                  <Store className="w-6 h-6" />
                </div>
              );
            })()}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-wide text-amber-100">
                  {activeTenant.name}
                </h1>
                <span className="bg-amber-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shadow shrink-0">
                  <Award className="w-3 h-3" /> BIS 916
                </span>
              </div>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-amber-500 shrink-0" /> {activeTenant.city}, {activeTenant.state}</span>
                <span className="hidden sm:inline">•</span>
                <span>Hallmark Lic: {activeTenant.hallmarkLicense}</span>
              </div>
            </div>
          </div>

          {/* Live Bullion Ticker */}
          <div className="bg-slate-800/90 border border-slate-700/80 px-3.5 py-2 rounded-2xl flex items-center gap-3 overflow-x-auto max-w-full text-xs font-mono">
            <div className="flex items-center gap-1 text-amber-400 font-bold shrink-0">
              <Sparkles className="w-3.5 h-3.5" /> LIVE RATES:
            </div>
            <div className="flex items-center gap-3 text-slate-200 whitespace-nowrap">
              <div>24K: <span className="text-amber-400 font-bold">₹{rates.gold24k}/g</span></div>
              <div>22K: <span className="text-amber-400 font-bold">₹{rates.gold22k}/g</span></div>
              <div>18K: <span className="text-amber-400 font-bold">₹{rates.gold18k}/g</span></div>
              <div>Silver: <span className="text-amber-400 font-bold">₹{rates.silver999}/g</span></div>
            </div>
          </div>

          {/* Admin / Staff Login Button */}
          <button
            onClick={() => openAdminLogin('staff')}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition shrink-0 whitespace-nowrap"
          >
            <span>Admin / Staff Login</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

        </div>
      </div>

      {/* Hero Promotional Banner */}
      {(() => {
        const safeBannerImg = sanitizeSafeUrl(activeTenant.bannerImage || '', { allowDataImage: true });
        return (
          <div className="max-w-7xl mx-auto px-4 mt-4 sm:mt-6">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl min-h-[190px] sm:min-h-[240px] md:min-h-[280px] lg:min-h-[320px] flex items-center p-5 sm:p-8 md:p-10 lg:p-12 shadow-xl border border-amber-600/40 bg-gradient-to-r from-amber-900 via-amber-800 to-amber-950 text-amber-50">
              {safeBannerImg ? (
                <>
                  <img
                    src={safeBannerImg}
                    alt={activeTenant.bannerHeadline || activeTenant.name}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-amber-950/70 to-amber-950/25" />
                </>
              ) : (
                <div className="absolute right-0 bottom-0 opacity-15 translate-x-10 translate-y-10 pointer-events-none">
                  <Sparkles className="w-52 h-52 sm:w-72 sm:h-72 lg:w-96 lg:h-96 text-amber-200" />
                </div>
              )}

              <div className="max-w-2xl relative z-10 space-y-2 sm:space-y-3">
                {activeTenant.bannerOffer && (
                  <span className="inline-block bg-amber-500/20 backdrop-blur-sm text-amber-200 text-[10px] sm:text-xs font-extrabold px-2.5 sm:px-3 py-1 rounded-full uppercase tracking-wider sm:tracking-widest border border-amber-400/35">
                    {activeTenant.bannerOffer}
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white font-serif leading-tight">
                  {activeTenant.bannerHeadline}
                </h2>
                {activeTenant.bannerSubtitle && (
                  <p className="text-amber-100/90 text-xs sm:text-sm md:text-base max-w-xl leading-relaxed">
                    {activeTenant.bannerSubtitle}
                  </p>
                )}
                <div className="pt-1 sm:pt-2 flex items-center gap-3">
                  <button 
                    onClick={() => {
                      const el = document.getElementById('catalog-grid');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 sm:px-6 sm:py-3 rounded-xl font-extrabold text-xs sm:text-sm shadow-lg transition"
                  >
                    Explore Collection
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Visual Category Tabs (Kisna Style) */}
      <div className="max-w-7xl mx-auto px-4 mt-8" id="catalog-grid">
        <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-5 py-2.5 rounded-2xl text-sm font-semibold shrink-0 transition-all ${
                selectedCategory === cat 
                  ? 'bg-amber-700 text-white shadow-md shadow-amber-900/20' 
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="max-w-7xl mx-auto px-4 mt-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          
          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input 
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-xl text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Purity Filter */}
          <div className="flex items-center gap-2 overflow-x-auto max-w-full">
            <span className="text-xs font-semibold text-slate-500 uppercase shrink-0">Purity:</span>
            {purities.map(p => (
              <button
                key={p}
                onClick={() => setSelectedPurity(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                  selectedPurity === p ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Budget Filter */}
          <div className="flex items-center gap-2 max-w-full">
            <span className="text-xs font-semibold text-slate-500 uppercase shrink-0">Budget:</span>
            <select
              value={selectedBudget}
              onChange={e => setSelectedBudget(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {budgets.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Product Grid */}
      <div className="max-w-7xl mx-auto px-4 mt-8">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
            <Sparkles className="w-12 h-12 text-amber-500 mx-auto mb-3 opacity-60" />
            <h3 className="text-lg font-bold text-slate-800">No jewelry pieces found</h3>
            <p className="text-sm text-slate-500 mt-1">Try switching categories or clearing search filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map(product => {
              let ratePerGram = rates.gold22k;
              if (product.purity === '24K') ratePerGram = rates.gold24k;
              else if (product.purity === '18K') ratePerGram = rates.gold18k;
              else if (product.purity === '9KT') ratePerGram = rates.gold9kt;
              else if (product.purity === 'Silver 999') ratePerGram = rates.silver999;

              const isFixedPrice = product.pricingMode === 'fixed_price';
              const isZeroMaking = isFixedPrice || product.makingChargeType === 'none';
              const goldVal = isFixedPrice ? 0 : product.netWeight * ratePerGram;
              const mc = isZeroMaking
                ? 0
                : product.makingChargeType === 'percent'
                ? (goldVal * product.makingChargeValue) / 100
                : product.netWeight * product.makingChargeValue;
              const approxTotal = isFixedPrice
                ? Math.round(((product.fixedPrice || 0) + product.stoneCharges) * 1.03)
                : Math.round((goldVal + mc + product.stoneCharges) * 1.03);

              const whatsappUrl = `https://wa.me/${sanitizeDigits(activeTenant.whatsapp)}?text=` + encodeURIComponent(
                `Hello *${activeTenant.name}*,\nI am inquiring about *${product.purity} ${product.category}* (SKU: ${product.sku}${product.huid ? `, HUID: ${product.huid}` : ''}) priced at approx ₹${approxTotal.toLocaleString('en-IN')}. Please share details.`
              );

              return (
                <div 
                  key={product.id}
                  className="bg-white rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200/80 overflow-hidden flex flex-col justify-between group cursor-pointer"
                  onClick={() => setActiveLightboxProduct(product)}
                >
                  <div className="relative aspect-square bg-slate-100 overflow-hidden">
                    {(() => {
                      const safeProdImg = sanitizeSafeUrl(product.imageUrl, { allowDataImage: true });
                      return safeProdImg ? (
                        <img 
                          src={safeProdImg} 
                          alt={product.sku}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-50 to-slate-100 text-amber-500">
                          <Sparkles className="w-12 h-12 opacity-60" />
                        </div>
                      );
                    })()}
                    <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                      {product.purity === 'Silver 999' ? 'Silver 999' : `${product.purity} Gold`}
                    </div>
                    {product.huid && (
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur text-slate-900 text-[10px] font-mono px-2 py-0.5 rounded-lg shadow">
                        {product.huid}
                      </div>
                    )}
                    {isZeroMaking && (
                      <div className="absolute bottom-3 left-3 bg-emerald-600/95 backdrop-blur text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow">
                        {isFixedPrice ? 'Fixed MRP • Zero Making' : 'Zero Making'}
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="text-xs text-amber-700 font-semibold uppercase">{product.category}</div>
                      <h3 className="font-bold text-slate-900 text-base mt-1 line-clamp-1">
                        {product.purity} {product.category}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono mt-1">
                        {isFixedPrice
                          ? `Fixed MRP${product.netWeight > 0 ? ` • ${product.netWeight}g` : ''} • SKU: ${product.sku}`
                          : `Net Wt: ${product.netWeight}g • SKU: ${product.sku}`}
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">
                          {isFixedPrice ? 'Fixed Price (+GST)' : 'Est. Price (+GST)'}
                        </div>
                        <div className="text-lg font-extrabold text-amber-700 font-mono">
                          ₹{approxTotal.toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-xl transition shadow"
                          title="Ask on WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => addToCustomerBag(product)}
                          className="bg-amber-600 hover:bg-amber-700 text-white p-2 rounded-xl transition shadow"
                          title="Add to Customer Bag"
                        >
                          <ShoppingBag className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Zoom Lightbox Modal */}
      {activeLightboxProduct && (
        <ProductZoomLightbox 
          product={activeLightboxProduct}
          rates={rates}
          onClose={() => setActiveLightboxProduct(null)}
          onAddToCart={p => addToCustomerBag(p)}
        />
      )}

      {/* Customer Bag Slide Modal */}
      {showBagModal && (
        <CustomerBagModal 
          bagItems={customerBag}
          onClose={() => setShowBagModal(false)}
          onRemove={removeFromCustomerBag}
          onClear={clearCustomerBag}
        />
      )}

      {/* Floating Customer Bag Button (Bottom Right) */}
      {customerBag.length > 0 && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={() => setShowBagModal(true)}
            className="bg-amber-600 hover:bg-amber-500 text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 font-bold text-sm animate-bounce"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Bag ({customerBag.length})</span>
          </button>
        </div>
      )}

    </div>
  );
};
