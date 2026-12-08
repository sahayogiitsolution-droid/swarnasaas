import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, BullionRates } from '../../types';
import { translations } from '../../i18n';
import { 
  Sparkles, Plus, Printer, Edit, Trash2, Search, 
  Upload, Download, ShieldCheck, Tag, Scale, X, Layers 
} from 'lucide-react';
import { DeviceImageUpload } from '../common/DeviceImageUpload';

export const InventoryRatesTab: React.FC = () => {
  const { 
    activeTenant, bullionRates, updateBullionRates, 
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
  const [makingType, setMakingType] = useState<'percent' | 'per_gram'>('per_gram');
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
    alert("24K gold rate updated! All 22K, 18K, 9KT purity rates and jewelry pricing have been automatically recalculated.");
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
    setGrossWeight(12);
    setStoneWeight(0.5);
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
    const netWeight = Number((grossWeight - stoneWeight).toFixed(2));

    const productData = {
      tenantId: activeTenant.id,
      sku,
      barcode,
      huid,
      hsn,
      category,
      purity,
      grossWeight: Number(grossWeight),
      stoneWeight: Number(stoneWeight),
      netWeight,
      wastagePercent: Number(wastagePercent),
      makingChargeType: makingType,
      makingChargeValue: Number(makingVal),
      stoneCharges: Number(stoneCharges),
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
                      <img src={product.imageUrl} alt="" className="w-10 h-10 rounded-xl object-cover border" />
                      <div>
                        <div className="font-bold text-slate-900">{product.sku}</div>
                        <div className="text-xs text-slate-400 font-mono">Barcode: {product.barcode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-semibold text-slate-800">{product.category}</div>
                    <span className="inline-block bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1">
                      {product.purity} Gold
                    </span>
                  </td>
                  <td className="py-4 px-6 font-mono text-xs">
                    <div>Gross: {product.grossWeight}g</div>
                    <div className="text-amber-700 font-bold">Net: {product.netWeight}g</div>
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">6-Digit HUID *</label>
                  <input 
                    type="text" 
                    required 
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gross Weight (g)</label>
                  <input 
                    type="number" 
                    step="0.01" 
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
                    value={stoneWeight} 
                    onChange={e => setStoneWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Making Charge Type</label>
                  <select
                    value={makingType}
                    onChange={e => setMakingType(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="per_gram">Per Gram (₹/g)</option>
                    <option value="percent">Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Making Charge Value</label>
                  <input 
                    type="number" 
                    value={makingVal} 
                    onChange={e => setMakingVal(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stone / Diamond ₹</label>
                  <input 
                    type="number" 
                    value={stoneCharges} 
                    onChange={e => setStoneCharges(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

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
