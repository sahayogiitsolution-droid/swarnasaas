import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, BullionRates } from '../../types';
import { translations } from '../../i18n';
import { 
  Sparkles, Plus, Printer, Edit, Trash2, Search, 
  Upload, Download, ShieldCheck, Tag, Scale, X, Layers,
  Image as ImageIcon, CheckCircle2, RotateCcw
} from 'lucide-react';
import { DeviceImageUpload } from '../common/DeviceImageUpload';
import { sanitizeSafeUrl } from '../../utils/securityGuard';

export const InventoryRatesTab: React.FC = () => {
  const { 
    activeTenant, updateTenant, bullionRates, updateBullionRates, 
    tenantCategories, addCategory, deleteCategory,
    products, addProduct, updateProduct, deleteProduct, lang 
  } = useStore();
  const t = translations[lang];

  const currentRates = bullionRates[activeTenant.id] || {
    gold24k: 7450, gold22k: 6850, gold18k: 5650, gold9kt: 3100, silver999: 92.5, updatedAt: new Date().toISOString()
  };

  const categories = tenantCategories[activeTenant.id] || [
    'Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'
  ];

  // Bullion form state (24K updates 22K, 18K, 9KT automatically)
  const [rate24k, setRate24k] = useState(currentRates.gold24k);
  const [rateSilver, setRateSilver] = useState(currentRates.silver999);
  const [ratesSavedMsg, setRatesSavedMsg] = useState<string | null>(null);

  // Storefront Hero Banner Customization State (per shop)
  const [bannerHeadline, setBannerHeadline] = useState(activeTenant.bannerHeadline || '');
  const [bannerSubtitle, setBannerSubtitle] = useState(activeTenant.bannerSubtitle || '');
  const [bannerOffer, setBannerOffer] = useState(activeTenant.bannerOffer || '');
  const [bannerImage, setBannerImage] = useState(activeTenant.bannerImage || '');
  const [bannerSavedMsg, setBannerSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const r = bullionRates[activeTenant.id];
    if (r) {
      setRate24k(r.gold24k);
      setRateSilver(r.silver999);
    }
    setBannerHeadline(activeTenant.bannerHeadline || '');
    setBannerSubtitle(activeTenant.bannerSubtitle || '');
    setBannerOffer(activeTenant.bannerOffer || '');
    setBannerImage(activeTenant.bannerImage || '');
    setRatesSavedMsg(null);
    setBannerSavedMsg(null);
  }, [activeTenant.id, activeTenant.bannerHeadline, activeTenant.bannerSubtitle, activeTenant.bannerOffer, activeTenant.bannerImage, bullionRates]);

  // Auto calculated rates based on 24K
  const calc22k = Math.round(rate24k * 0.916);
  const calc18k = Math.round(rate24k * 0.750);
  const calc9kt = Math.round(rate24k * 0.375);

  // New Category input state
  const [newCatName, setNewCatName] = useState('');

  // SKU Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [huid, setHuid] = useState('');
  const [hsn, setHsn] = useState('7113');
  const [category, setCategory] = useState(categories[0] || 'Rings');
  const [purity, setPurity] = useState<'24K' | '22K' | '18K' | '9KT' | 'Silver 999'>('22K');
  const [grossWeight, setGrossWeight] = useState<number>(10);
  const [stoneWeight, setStoneWeight] = useState<number>(0);
  const [wastagePercent, setWastagePercent] = useState<number>(10);
  const [pricingMode, setPricingMode] = useState<'weight_based' | 'fixed_price'>('weight_based');
  const [fixedPrice, setFixedPrice] = useState<number>(0);
  const [makingType, setMakingType] = useState<'percent' | 'per_gram' | 'none'>('per_gram');
  const [makingVal, setMakingVal] = useState<number>(600);
  const [stoneCharges, setStoneCharges] = useState<number>(0);
  const [stockQty, setStockQty] = useState<number>(3);
  const [reorderAlert, setReorderAlert] = useState<number>(1);
  const [location, setLocation] = useState('Counter-1');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&auto=format&fit=crop&q=80');

  // Barcode Tag Modal state
  const [tagModalProduct, setTagModalProduct] = useState<Product | null>(null);

  const handleSaveRates = (e: React.FormEvent) => {
    e.preventDefault();
    updateBullionRates(activeTenant.id, Number(rate24k), Number(rateSilver));
    setRatesSavedMsg('24K, 22K, 18K, 9KT & Silver rates updated across storefront & POS!');
    window.setTimeout(() => setRatesSavedMsg(null), 4000);
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenant({
      ...activeTenant,
      bannerHeadline: bannerHeadline.trim() || `${activeTenant.name} Collection`,
      bannerSubtitle: bannerSubtitle.trim(),
      bannerOffer: bannerOffer.trim(),
      bannerImage: bannerImage.trim() || undefined,
    });
    setBannerSavedMsg('Storefront hero banner updated & synced for all devices!');
    window.setTimeout(() => setBannerSavedMsg(null), 4000);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(activeTenant.id, newCatName.trim());
    setNewCatName('');
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setSku(`SMJ-${Math.floor(100 + Math.random()*900)}`);
    setBarcode(`890${Math.floor(1000000 + Math.random()*9000000)}`);
    setHuid(`HUID${Math.floor(10000 + Math.random()*90000)}`);
    setCategory(categories[0] || 'Rings');
    setPricingMode('weight_based');
    setFixedPrice(0);
    setMakingType('per_gram');
    setMakingVal(600);
    setGrossWeight(12);
    setStoneWeight(0.5);
    setStoneCharges(0);
    setShowModal(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingId(p.id);
    setSku(p.sku);
    setBarcode(p.barcode);
    setHuid(p.huid);
    setHsn(p.hsn);
    setCategory(p.category);
    setPurity(p.purity);
    setGrossWeight(p.grossWeight);
    setStoneWeight(p.stoneWeight);
    setWastagePercent(p.wastagePercent);
    setPricingMode(p.pricingMode || 'weight_based');
    setFixedPrice(p.fixedPrice || 0);
    setMakingType(p.makingChargeType);
    setMakingVal(p.makingChargeValue);
    setStoneCharges(p.stoneCharges);
    setStockQty(p.stockQty);
    setReorderAlert(p.reorderAlert);
    setLocation(p.location);
    setImageUrl(p.imageUrl);
    setShowModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const netWeight = Number(Math.max(0, grossWeight - stoneWeight).toFixed(2));
    const isFixedPrice = pricingMode === 'fixed_price';
    const effectiveMakingType = isFixedPrice ? 'none' : makingType;
    const effectiveMakingVal = effectiveMakingType === 'none' ? 0 : Number(makingVal);

    const productData = {
      tenantId: activeTenant.id,
      sku,
      barcode,
      huid: huid.trim() || 'NA',
      hsn,
      category,
      purity,
      grossWeight: Number(grossWeight) || 0,
      stoneWeight: Number(stoneWeight) || 0,
      netWeight,
      wastagePercent: effectiveMakingType === 'none' ? 0 : Number(wastagePercent),
      makingChargeType: effectiveMakingType,
      makingChargeValue: effectiveMakingVal,
      pricingMode,
      fixedPrice: isFixedPrice ? Math.max(0, Number(fixedPrice)) : undefined,
      stoneCharges: isFixedPrice ? 0 : Number(stoneCharges),
      stockQty: Number(stockQty),
      reorderAlert: Number(reorderAlert),
      location,
      imageUrl
    };

    if (editingId) {
      updateProduct({ ...productData, id: editingId });
    } else {
      addProduct(productData);
    }
    setShowModal(false);
  };

  const tenantProducts = products.filter(p => p.tenantId === activeTenant.id);

  return (
    <div className="space-y-8">
      
      {/* Live Bullion Rate Engine (24K Master Update) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              Live Bullion Rate Master (Update 24K to Auto-Calculate All Purities)
            </h2>
            <p className="text-xs text-slate-500">
              Updating 24K rate instantly recalculates 22K (91.6%), 18K (75%), and 9KT (37.5%) across all store pricing and POS.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Last Updated: {new Date(currentRates.updatedAt).toLocaleTimeString()}
          </span>
        </div>

        <form onSubmit={handleSaveRates} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-amber-50 p-3 rounded-xl border border-amber-300">
            <label className="block text-xs font-bold text-amber-900 mb-1">24K (999) ₹/g *</label>
            <input 
              type="number" 
              required
              value={rate24k} 
              onChange={e => setRate24k(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded-xl font-mono text-base font-extrabold text-amber-700 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border">
            <label className="block text-xs font-semibold text-slate-600 mb-1">22K (916) ₹/g (Auto)</label>
            <div className="px-3 py-2 font-mono text-sm font-bold text-slate-800">₹{calc22k}</div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border">
            <label className="block text-xs font-semibold text-slate-600 mb-1">18K (750) ₹/g (Auto)</label>
            <div className="px-3 py-2 font-mono text-sm font-bold text-slate-800">₹{calc18k}</div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border">
            <label className="block text-xs font-semibold text-slate-600 mb-1">9KT (375) ₹/g (Auto)</label>
            <div className="px-3 py-2 font-mono text-sm font-bold text-slate-800">₹{calc9kt}</div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Silver (999) ₹/g</label>
            <input 
              type="number" 
              step="0.1"
              value={rateSilver} 
              onChange={e => setRateSilver(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded-xl font-mono text-sm font-bold text-slate-700 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 px-4 rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1"
            >
              <span>{t.saveRates}</span>
            </button>
          </div>
        </form>
        {ratesSavedMsg && (
          <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{ratesSavedMsg}</span>
          </div>
        )}
      </div>

      {/* Storefront Hero Banner & Shop Branding Customization */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-amber-600" />
              Storefront Hero Banner ({activeTenant.name})
            </h3>
            <p className="text-xs text-slate-500">
              Ideal image size: <strong className="text-slate-700">1200 × 400 px (3:1 Landscape)</strong> — mobile, tablet aur laptop par automatic responsive fit hota hai.
            </p>
          </div>
          {bannerImage && (
            <button
              type="button"
              onClick={() => setBannerImage('')}
              className="text-xs font-semibold text-slate-600 hover:text-rose-700 bg-slate-100 hover:bg-rose-50 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default Gold Theme
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBanner} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Banner Headline</label>
              <input
                type="text"
                required
                value={bannerHeadline}
                onChange={(e) => setBannerHeadline(e.target.value)}
                placeholder="e.g. Royal Bridal Gold Collection"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Top Offer Tagline</label>
              <input
                type="text"
                value={bannerOffer}
                onChange={(e) => setBannerOffer(e.target.value)}
                placeholder="e.g. FLAT 25% OFF ON MAKING CHARGES"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subtitle / Description</label>
              <input
                type="text"
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                placeholder="e.g. Exquisite BIS 916 Hallmarked Gold & Certified Diamonds"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <DeviceImageUpload
              value={bannerImage}
              onChange={setBannerImage}
              label="Banner Background Photo (1200 × 400 px recommended)"
              maxDimension={1200}
              aspectRatio="banner"
            />
          </div>

          <div className="flex flex-col justify-between space-y-3">
            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">Live Storefront Preview (Responsive 3:1)</span>
              <div className="relative overflow-hidden rounded-2xl aspect-[3/1] min-h-[150px] flex items-center p-5 bg-gradient-to-r from-amber-900 via-amber-800 to-amber-950 text-amber-50 border border-amber-600/40 shadow-md">
                {sanitizeSafeUrl(bannerImage, { allowDataImage: true }) ? (
                  <>
                    <img
                      src={sanitizeSafeUrl(bannerImage, { allowDataImage: true })}
                      alt="Banner Preview"
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-amber-950/70 to-amber-950/25" />
                  </>
                ) : (
                  <div className="absolute right-0 bottom-0 opacity-15 translate-x-6 translate-y-6 pointer-events-none">
                    <Sparkles className="w-36 h-36 text-amber-200" />
                  </div>
                )}
                <div className="relative z-10 max-w-md space-y-1.5">
                  {bannerOffer && (
                    <span className="inline-block bg-amber-500/25 text-amber-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider border border-amber-400/35">
                      {bannerOffer}
                    </span>
                  )}
                  <div className="text-lg sm:text-xl font-extrabold font-serif text-white leading-tight line-clamp-2">
                    {bannerHeadline || 'Your Storefront Headline'}
                  </div>
                  {bannerSubtitle && (
                    <p className="text-[11px] text-amber-100/90 line-clamp-2">{bannerSubtitle}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {bannerSavedMsg && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{bannerSavedMsg}</span>
                </div>
              )}
              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-amber-300 py-3 px-4 rounded-xl text-xs font-bold shadow transition"
              >
                Save Storefront Banner for {activeTenant.name}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Jewelry Category Master (Add / Delete Category) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-600" />
              Jewelry Category Master (Add / Delete Categories)
            </h3>
            <p className="text-xs text-slate-500">Manage categories available for your inventory items and storefront.</p>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-3 max-w-md">
          <input 
            type="text" 
            placeholder="New Category Name (e.g. Nose Pin)"
            value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            className="flex-1 px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow transition"
          >
            + Add Category
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap pt-2">
          {categories.map(cat => (
            <div key={cat} className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 border">
              <span>{cat}</span>
              {categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => deleteCategory(activeTenant.id, cat)}
                  className="text-rose-500 hover:text-rose-700 font-bold"
                  title="Delete Category"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        {/* One-Click Zero-Making / MRP Category Presets */}
        {(() => {
          const zeroMakingPresets = ['Coins & Bullion', 'Silver Gift Items', 'Fixed Price (MRP)', 'Zero Making'];
          const missingPresets = zeroMakingPresets.filter((p) => !categories.includes(p));
          if (missingPresets.length === 0) return null;
          return (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-amber-800">
                Quick Add Zero-Making / Fixed-Price Categories:
              </span>
              {missingPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addCategory(activeTenant.id, preset)}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg text-[11px] font-bold transition"
                >
                  + {preset}
                </button>
              ))}
            </div>
          );
        })()}
      </div>

      {/* SKU Master & Inventory Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">SKU Master & Inventory Vault</h3>
            <p className="text-xs text-slate-500">Manage barcodes, HUID tags, weights, and secure counter locations.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenAdd}
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
            >
              <Plus className="w-4 h-4" />
              {t.addSku}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Item & SKU</th>
                <th className="py-3.5 px-6">Category / Purity</th>
                <th className="py-3.5 px-6">Weights (Gross / Net)</th>
                <th className="py-3.5 px-6">HUID / HSN</th>
                <th className="py-3.5 px-6">Location</th>
                <th className="py-3.5 px-6">Stock Qty</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantProducts.map(product => (
                <tr key={product.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const safeProdImg = sanitizeSafeUrl(product.imageUrl, { allowDataImage: true });
                        return safeProdImg ? (
                          <img src={safeProdImg} alt={product.sku} className="w-10 h-10 rounded-xl object-cover border shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        );
                      })()}
                      <div>
                        <div className="font-bold text-slate-900">{product.sku}</div>
                        <div className="text-xs text-slate-400 font-mono">Barcode: {product.barcode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-semibold text-slate-800">{product.category}</div>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      <span className="inline-block bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {product.purity}
                      </span>
                      {product.pricingMode === 'fixed_price' ? (
                        <span className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          MRP: ₹{(product.fixedPrice || 0).toLocaleString('en-IN')}
                        </span>
                      ) : product.makingChargeType === 'none' || product.makingChargeValue === 0 ? (
                        <span className="inline-block bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Zero Making
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="py-4 px-6 font-mono text-xs">
                    {product.pricingMode === 'fixed_price' && product.netWeight === 0 ? (
                      <div className="text-emerald-700 font-bold">Fixed Piece Rate</div>
                    ) : (
                      <>
                        <div>Gross: {product.grossWeight}g</div>
                        <div className="text-amber-700 font-bold">Net: {product.netWeight}g</div>
                      </>
                    )}
                  </td>
                  <td className="py-4 px-6 font-mono text-xs text-slate-600">
                    <div className="text-amber-600 font-bold">{product.huid}</div>
                    <div className="text-slate-400">HSN: {product.hsn}</div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-lg font-medium">
                      {product.location}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`font-bold ${product.stockQty <= product.reorderAlert ? 'text-rose-600' : 'text-slate-800'}`}>
                      {product.stockQty} units
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setTagModalProduct(product)}
                        title="Print Barcode Tag"
                        className="bg-slate-100 hover:bg-amber-100 hover:text-amber-800 text-slate-700 p-2 rounded-xl transition"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(product)}
                        title="Edit Item"
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-xl transition"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteProduct(product.id)}
                        title="Delete Item"
                        className="bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-700 p-2 rounded-xl transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit SKU Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-amber-600/30 my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                {editingId ? 'Edit Jewelry SKU' : 'Add New Jewelry SKU'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">SKU Code *</label>
                  <input 
                    type="text" 
                    required 
                    value={sku} 
                    onChange={e => setSku(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Barcode / RFID</label>
                  <input 
                    type="text" 
                    value={barcode} 
                    onChange={e => setBarcode(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    HUID / Tag {pricingMode === 'fixed_price' ? '(Optional)' : '*'}
                  </label>
                  <input 
                    type="text" 
                    required={pricingMode !== 'fixed_price'} 
                    value={huid} 
                    onChange={e => setHuid(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">HSN Code</label>
                  <input 
                    type="text" 
                    value={hsn} 
                    onChange={e => setHsn(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing Mode Selector: Weight-Based vs Fixed Price (MRP) */}
              <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-amber-900">
                  Item Billing / Pricing Type
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPricingMode('weight_based')}
                    className={`py-2 px-3 rounded-xl border transition ${
                      pricingMode === 'weight_based'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Weight Based (With / Without Making)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPricingMode('fixed_price');
                      setMakingType('none');
                      setMakingVal(0);
                    }}
                    className={`py-2 px-3 rounded-xl border transition ${
                      pricingMode === 'fixed_price'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Fixed Price / MRP (Bina Making)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Purity</label>
                  <select
                    value={purity}
                    onChange={e => setPurity(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="24K">24K (999)</option>
                    <option value="22K">22K (916)</option>
                    <option value="18K">18K (750)</option>
                    <option value="9KT">9KT (375)</option>
                    <option value="Silver 999">Silver 999</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Gross Weight (g) {pricingMode === 'fixed_price' ? '(Opt)' : ''}
                  </label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0"
                    value={grossWeight} 
                    onChange={e => setGrossWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stone Weight (g)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0"
                    value={stoneWeight} 
                    onChange={e => setStoneWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {pricingMode === 'fixed_price' ? (
                <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl">
                  <label className="block text-xs font-bold text-emerald-900 mb-1">
                    Fixed Selling Price / MRP (₹ — Zero Making Charge) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 2500"
                    value={fixedPrice || ''}
                    onChange={e => setFixedPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono font-bold text-emerald-800 bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Making Charge Type</label>
                    <select
                      value={makingType}
                      onChange={e => {
                        const next = e.target.value as 'percent' | 'per_gram' | 'none';
                        setMakingType(next);
                        if (next === 'none') setMakingVal(0);
                      }}
                      className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    >
                      <option value="per_gram">Per Gram (₹/g)</option>
                      <option value="percent">Percentage (%)</option>
                      <option value="none">No Making Charge (₹0)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Making Charge Value</label>
                    <input 
                      type="number" 
                      min="0"
                      disabled={makingType === 'none'}
                      value={makingType === 'none' ? 0 : makingVal} 
                      onChange={e => setMakingVal(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-xl text-sm font-mono disabled:bg-slate-100 disabled:text-slate-400 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Stone / Diamond ₹</label>
                    <input 
                      type="number" 
                      min="0"
                      value={stoneCharges} 
                      onChange={e => setStoneCharges(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stock Qty</label>
                  <input 
                    type="number" 
                    value={stockQty} 
                    onChange={e => setStockQty(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Safe Location</label>
                  <input 
                    type="text" 
                    value={location} 
                    onChange={e => setLocation(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <DeviceImageUpload
                  value={imageUrl}
                  onChange={setImageUrl}
                  label="Jewelry Photo (Upload from Device / Gallery / Camera)"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-bold shadow"
                >
                  {editingId ? 'Update SKU' : 'Save SKU to Vault'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Jewelry Barcode Tag Modal */}
      {tagModalProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-300 text-center space-y-4">
            <div className="border-2 border-dashed border-slate-300 p-4 rounded-2xl bg-amber-50/40">
              <div className="font-serif font-bold text-slate-900 text-base">{activeTenant.name}</div>
              <div className="text-[10px] text-slate-500 font-mono">BIS Hallmark: {activeTenant.hallmarkLicense}</div>
              
              <div className="my-3 font-mono text-xl tracking-widest font-extrabold text-slate-950">
                ||| ||| || |||| |||
              </div>
              <div className="text-xs font-bold text-amber-800">{tagModalProduct.sku}</div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono mt-3 pt-3 border-t border-amber-200">
                <div>Purity: <b>{tagModalProduct.purity}</b></div>
                <div>Net Wt: <b>{tagModalProduct.netWeight}g</b></div>
                <div className="col-span-2">HUID: <span className="text-amber-700 font-bold">{tagModalProduct.huid}</span></div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setTagModalProduct(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white py-2 rounded-xl text-xs font-bold shadow"
              >
                Print Tag
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
