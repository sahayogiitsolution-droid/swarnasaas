import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, Invoice, InvoiceItem, OldGoldExchange } from '../../types';
import { translations } from '../../i18n';
import { 
  Calculator, Trash2, Printer, AlertCircle 
} from 'lucide-react';
import { InvoicePreviewModal } from './InvoicePreviewModal';

export const PosBillingTab: React.FC = () => {
  const { 
    activeTenant, bullionRates, products, 
    kittyMembers, createInvoice, lang 
  } = useStore();
  const t = translations[lang];

  const rates = bullionRates[activeTenant.id] || { gold24k: 7450, gold22k: 6850, gold18k: 5650, gold9kt: 3100, silver999: 92.5 };

  // POS state
  const [billType, setBillType] = useState<'estimate' | 'gst_invoice'>('gst_invoice');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerPan, setCustomerPan] = useState('');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card' | 'neft' | 'khata'>('upi');
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [discountMode, setDiscountMode] = useState<'amount' | 'percent'>('amount');
  const [discountInput, setDiscountInput] = useState<string>('');

  const [selectedItems, setSelectedItems] = useState<InvoiceItem[]>([]);
  const [selectedProductSku, setSelectedProductSku] = useState('');

  // Old Gold Exchange state
  const [enableOldGold, setEnableOldGold] = useState(false);
  const [oldGoldPurity, setOldGoldPurity] = useState('22K');
  const [oldGoldGross, setOldGoldGross] = useState<number>(0);
  const [oldGoldDustPct, setOldGoldDustPct] = useState<number>(5);
  const [oldGoldRate, setOldGoldRate] = useState<number>(rates.gold22k);

  // Kitty Redemption state
  const [selectedKittyMemberId, setSelectedKittyMemberId] = useState('');

  // Invoice print preview modal state
  const [printedInvoice, setPrintedInvoice] = useState<Invoice | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const tenantProducts = products.filter(p => p.tenantId === activeTenant.id);
  const tenantKittyMembers = kittyMembers.filter(k => k.tenantId === activeTenant.id && k.status !== 'redeemed');

  const handleAddItem = (prod: Product) => {
    let ratePerGram = rates.gold22k;
    if (prod.purity === '24K') ratePerGram = rates.gold24k;
    else if (prod.purity === '18K') ratePerGram = rates.gold18k;
    else if (prod.purity === '9KT') ratePerGram = rates.gold9kt;
    else if (prod.purity === 'Silver 999') ratePerGram = rates.silver999;

    const goldVal = prod.netWeight * ratePerGram;
    const mc = prod.makingChargeType === 'percent' ? (goldVal * prod.makingChargeValue)/100 : prod.netWeight * prod.makingChargeValue;
    const total = goldVal + mc + prod.stoneCharges;

    const newItem: InvoiceItem = {
      productId: prod.id,
      sku: prod.sku,
      name: `${prod.purity} ${prod.category}`,
      purity: prod.purity,
      netWeight: prod.netWeight,
      rate: ratePerGram,
      makingCharge: mc,
      stoneCharges: prod.stoneCharges,
      total: Math.round(total)
    };

    setSelectedItems(prev => [...prev, newItem]);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCartItem = (index: number, field: 'rate' | 'makingCharge' | 'stoneCharges' | 'netWeight', val: number) => {
    setSelectedItems(prev => prev.map((item, idx) => {
      if (idx !== index) return item;
      const updated = { ...item, [field]: val };
      const goldVal = updated.netWeight * updated.rate;
      const total = Math.round(goldVal + Number(updated.makingCharge) + Number(updated.stoneCharges));
      return { ...updated, total };
    }));
  };

  // Calculations
  const subtotal = selectedItems.reduce((acc, item) => acc + item.total, 0);

  // Old gold exchange value
  const oldGoldNetWt = enableOldGold ? Math.max(0, oldGoldGross * (1 - oldGoldDustPct/100)) : 0;
  const oldGoldValue = enableOldGold ? Math.round(oldGoldNetWt * oldGoldRate) : 0;

  // Kitty redemption value
  const selectedKitty = tenantKittyMembers.find(k => k.id === selectedKittyMemberId);
  const kittyValue = selectedKitty ? (selectedKitty.mode === 'gold_grams' ? selectedKitty.goldAccumulatedGrams * rates.gold22k : selectedKitty.cashAccumulated) : 0;

  // Discount calculation (₹ Amount or % of Subtotal)
  const rawDiscountVal = Math.max(0, Number(discountInput) || 0);
  const effectiveDiscountPct = discountMode === 'percent' ? Math.min(100, rawDiscountVal) : 0;
  const discountAmount =
    discountMode === 'percent'
      ? Math.round((subtotal * effectiveDiscountPct) / 100)
      : Math.min(subtotal, Math.round(rawDiscountVal));
  const netAfterDiscount = Math.max(0, subtotal - discountAmount);

  const taxableAmount = Math.max(0, netAfterDiscount - oldGoldValue - kittyValue);
  const cgst = billType === 'gst_invoice' ? taxableAmount * 0.015 : 0;
  const sgst = billType === 'gst_invoice' ? taxableAmount * 0.015 : 0;
  const grandTotal = Math.round(taxableAmount + cgst + sgst);

  const panAlertRequired = grandTotal > 200000 && !customerPan;

  const handleCheckout = () => {
    setCheckoutError(null);
    if (selectedItems.length === 0) {
      setCheckoutError("Please add at least one jewelry item to the POS cart.");
      return;
    }
    const finalCustomerName = customerName.trim() || "Walk-in Customer";
    const rawPhone = customerPhone.trim() || "9999999999";
    const finalCustomerPhone = rawPhone.startsWith('+91') ? rawPhone : `+91 ${rawPhone}`;

    if (panAlertRequired) {
      setCheckoutError("Mandatory PAN Card number required for cash/bill transactions exceeding ₹2,00,000 as per Income Tax compliance rules.");
      return;
    }

    let oldGoldExchangeObj: OldGoldExchange | undefined = undefined;
    if (enableOldGold && oldGoldGross > 0) {
      oldGoldExchangeObj = {
        purity: oldGoldPurity,
        grossWeight: oldGoldGross,
        dustDeductionPercent: oldGoldDustPct,
        netWeight: Number(oldGoldNetWt.toFixed(2)),
        ratePerGram: oldGoldRate,
        value: oldGoldValue
      };
    }

    const finalAmountPaid = amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput));
    const finalBalanceDue = Math.max(0, grandTotal - finalAmountPaid);

    const newInv = createInvoice({
      tenantId: activeTenant.id,
      type: billType,
      customerName: finalCustomerName,
      customerPhone: finalCustomerPhone,
      customerGstin: customerGstin || undefined,
      customerPan: customerPan || undefined,
      items: selectedItems,
      oldGoldExchange: oldGoldExchangeObj,
      kittyRedemptionAmount: kittyValue > 0 ? kittyValue : undefined,
      subtotal,
      cgst,
      sgst,
      discount: discountAmount,
      roundOff: 0,
      grandTotal,
      amountPaid: finalAmountPaid,
      balanceDue: finalBalanceDue,
      paymentMode,
      status: finalBalanceDue > 0 ? 'unpaid' : 'paid',
      panAlertRequired
    });

    setPrintedInvoice(newInv);
    // Reset form
    setSelectedItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setAmountPaidInput('');
    setDiscountInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* Left 2 Cols: Item Selector & Cart */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Document Type Switch */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calculator className="w-5 h-5 text-amber-600" />
            <span className="font-bold text-slate-900">POS Document Mode:</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBillType('estimate')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                billType === 'estimate' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {t.estimateMode}
            </button>
            <button
              onClick={() => setBillType('gst_invoice')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                billType === 'gst_invoice' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {t.taxInvoiceMode}
            </button>
          </div>
        </div>

        {/* Product Fast Selector */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <h3 className="font-bold text-slate-900 text-base">Select Item from Inventory Vault</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {tenantProducts.map(p => (
              <button
                key={p.id}
                onClick={() => handleAddItem(p)}
                className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 hover:border-amber-500 bg-slate-50 hover:bg-amber-50/40 text-left transition group"
              >
                <img src={p.imageUrl} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                <div className="overflow-hidden">
                  <div className="font-bold text-slate-900 text-xs truncate">{p.purity} {p.category}</div>
                  <div className="text-[10px] text-slate-500 font-mono">SKU: {p.sku} • {p.netWeight}g</div>
                  <div className="text-xs font-extrabold text-amber-700 mt-0.5">+ Add to Cart</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Items Cart Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Current POS Bill Cart ({selectedItems.length} items)</h3>
            {selectedItems.length > 0 && (
              <button onClick={() => setSelectedItems([])} className="text-xs text-rose-600 font-semibold hover:underline">
                Clear Cart
              </button>
            )}
          </div>

          {selectedItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No items added to POS bill yet. Select jewelry items above.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4">SKU / Item</th>
                  <th className="py-3 px-4">Purity & Net Wt</th>
                  <th className="py-3 px-4">Rate / Making</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {selectedItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-400 font-mono">SKU: {item.sku}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <div className="font-bold text-slate-800">{item.purity}</div>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-slate-400">Net:</span>
                        <input
                          type="number"
                          step="0.01"
                          value={item.netWeight}
                          onChange={e => handleUpdateCartItem(idx, 'netWeight', Number(e.target.value))}
                          className="w-16 px-1.5 py-0.5 border rounded font-bold text-amber-800 bg-white focus:ring-1 focus:ring-amber-500"
                          title="Edit Net Gold Weight"
                        />
                        <span>g</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 space-y-1.5">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-500 w-12">Rate/g:</span>
                        <div className="relative flex items-center">
                          <span className="absolute left-1.5 text-[10px] text-slate-400">₹</span>
                          <input
                            type="number"
                            value={item.rate}
                            onChange={e => handleUpdateCartItem(idx, 'rate', Number(e.target.value))}
                            className="w-20 pl-4 pr-1 py-0.5 border rounded font-bold text-amber-700 bg-white focus:ring-1 focus:ring-amber-500"
                            title="Edit Gold Rate per gram"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-500 w-12">Making:</span>
                        <div className="relative flex items-center">
                          <span className="absolute left-1.5 text-[10px] text-slate-400">₹</span>
                          <input
                            type="number"
                            value={item.makingCharge}
                            onChange={e => handleUpdateCartItem(idx, 'makingCharge', Number(e.target.value))}
                            className="w-20 pl-4 pr-1 py-0.5 border rounded font-bold text-slate-800 bg-white focus:ring-1 focus:ring-amber-500"
                            title="Edit Making Charge"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      <div className="font-extrabold text-slate-900 text-sm">
                        ₹{item.total.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Gold: ₹{Math.round(item.netWeight * item.rate).toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button onClick={() => handleRemoveItem(idx)} className="text-rose-500 hover:text-rose-700 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>

      {/* Right Col: Customer Info, Old Gold, Kitty, Payment & Checkout */}
      <div className="space-y-6">
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <h3 className="font-bold text-slate-900 text-base">Customer & Payment Details</h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Name *</label>
            <input 
              type="text" 
              required
              placeholder="Full Name"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Phone *</label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-500">+91</span>
              <input 
                type="text" 
                required
                placeholder="98000 00000"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {billType === 'gst_invoice' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">B2B GSTIN</label>
                <input 
                  type="text" 
                  placeholder="24AAAAA..."
                  value={customerGstin}
                  onChange={e => setCustomerGstin(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">PAN Card (&gt;₹2L)</label>
                <input 
                  type="text" 
                  placeholder="ABCDE1234F"
                  value={customerPan}
                  onChange={e => setCustomerPan(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 ${
                    panAlertRequired ? 'border-rose-500 bg-rose-50' : 'focus:ring-amber-500'
                  }`}
                />
              </div>
            </div>
          )}

          {panAlertRequired && (
            <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Mandatory PAN Card required for transactions &gt;₹2 Lakhs under Income Tax Act.</span>
            </div>
          )}

          {/* Old Gold Exchange Toggle */}
          <div className="border-t pt-4 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={enableOldGold}
                onChange={e => setEnableOldGold(e.target.checked)}
                className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
              <span className="font-bold text-sm text-slate-900">{t.oldGoldExchange} (URD)</span>
            </label>

            {enableOldGold && (
              <div className="bg-slate-50 p-3 rounded-2xl border space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Gross Weight (g)</label>
                    <input 
                      type="number" 
                      value={oldGoldGross} 
                      onChange={e => setOldGoldGross(Number(e.target.value))}
                      className="w-full px-2 py-1.5 border rounded-lg font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Melting / Dust Ded %</label>
                    <input 
                      type="number" 
                      value={oldGoldDustPct} 
                      onChange={e => setOldGoldDustPct(Number(e.target.value))}
                      className="w-full px-2 py-1.5 border rounded-lg font-mono text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-between font-mono font-semibold pt-1 text-amber-800">
                  <span>Net URD Value Deducted:</span>
                  <span>- ₹{oldGoldValue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Gold Kitty Redemption */}
          {tenantKittyMembers.length > 0 && (
            <div className="border-t pt-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">{t.kittyRedemption}</label>
              <select
                value={selectedKittyMemberId}
                onChange={e => setSelectedKittyMemberId(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Select Matured / Active Kitty Member --</option>
                {tenantKittyMembers.map(km => (
                  <option key={km.id} value={km.id}>
                    {km.memberName} ({km.totalMonthsPaid}/12 Months - {km.goldAccumulatedGrams}g Gold)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Payment Mode */}
          <div className="border-t pt-4 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Payment Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {['cash', 'upi', 'card', 'neft', 'khata'].map((modeOption) => (
                <button
                  key={modeOption}
                  type="button"
                  onClick={() => setPaymentMode(modeOption as any)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold uppercase transition ${
                    paymentMode === modeOption ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {modeOption}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Split & Udhaar / Baki Management */}
          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-800">
                Amount Received / Paid Now (जमा राशि)
              </label>
              <button
                type="button"
                onClick={() => setAmountPaidInput(String(grandTotal))}
                className="text-[11px] font-bold text-amber-700 hover:underline"
              >
                Full Payment
              </button>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-500">₹</span>
              <input 
                type="number" 
                placeholder={`e.g. ${grandTotal}`}
                value={amountPaidInput}
                onChange={e => setAmountPaidInput(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border rounded-xl text-sm font-mono font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            {grandTotal - (amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput))) > 0 && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl space-y-1">
                <div className="flex justify-between items-center text-xs font-bold text-rose-800">
                  <span>Baki / Udhaar (उधार / बाकी राशि):</span>
                  <span className="font-mono text-sm font-extrabold text-rose-600">
                    ₹{(grandTotal - (amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput)))).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-[10px] text-rose-600 font-medium">
                  ✓ Remaining balance will be auto-synced to Customer Khata ledger under this customer's name.
                </p>
              </div>
            )}
          </div>

          {/* Discount Tab (% or ₹ Amount) */}
          <div className="border-t pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-800">
                Discount (छूट)
              </label>
              <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setDiscountMode('amount');
                    setDiscountInput('');
                  }}
                  className={`px-2.5 py-1 rounded-md transition ${
                    discountMode === 'amount'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ₹ Amount
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiscountMode('percent');
                    setDiscountInput('');
                  }}
                  className={`px-2.5 py-1 rounded-md transition ${
                    discountMode === 'percent'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  % Percent
                </button>
              </div>
            </div>

            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-500">
                {discountMode === 'amount' ? '₹' : '%'}
              </span>
              <input
                type="number"
                min="0"
                max={discountMode === 'percent' ? 100 : undefined}
                step={discountMode === 'percent' ? '0.1' : '1'}
                placeholder={discountMode === 'amount' ? 'Enter discount in ₹ (e.g. 500)' : 'Enter discount % (e.g. 5)'}
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-full pl-8 pr-24 py-2 border rounded-xl text-sm font-mono font-bold text-emerald-700 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              {discountAmount > 0 && (
                <span className="absolute right-3 text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  - ₹{discountAmount.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>

          {/* Bill Grand Total Summary */}
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-2 font-mono text-sm">
            <div className="flex justify-between text-slate-700">
              <span>Subtotal:</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            {discountAmount > 0 && (
              <>
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Discount{discountMode === 'percent' ? ` (${effectiveDiscountPct}%)` : ''}:
                  </span>
                  <span>- ₹{discountAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-800 text-xs border-t border-amber-200/80 pt-1">
                  <span>Net Subtotal:</span>
                  <span>₹{netAfterDiscount.toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
            {enableOldGold && oldGoldValue > 0 && (
              <div className="flex justify-between text-rose-700">
                <span>Old Gold Exchange:</span>
                <span>- ₹{oldGoldValue.toLocaleString('en-IN')}</span>
              </div>
            )}
            {kittyValue > 0 && (
              <div className="flex justify-between text-purple-700">
                <span>Kitty Redemption:</span>
                <span>- ₹{kittyValue.toLocaleString('en-IN')}</span>
              </div>
            )}
            {billType === 'gst_invoice' && (
              <>
                <div className="flex justify-between text-slate-600 text-xs">
                  <span>CGST (1.5%):</span>
                  <span>₹{Math.round(cgst).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600 text-xs">
                  <span>SGST (1.5%):</span>
                  <span>₹{Math.round(sgst).toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
            <div className="flex justify-between items-center text-base font-extrabold text-slate-900 border-t border-amber-300 pt-2 font-sans">
              <span>{t.grandTotal}:</span>
              <span className="text-xl text-amber-700 font-mono">₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-emerald-800 pt-1">
              <span>Paid Amount (जमा):</span>
              <span>₹{(amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput))).toLocaleString('en-IN')}</span>
            </div>
            {(grandTotal - (amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput)))) > 0 && (
              <div className="flex justify-between text-xs font-extrabold text-rose-700">
                <span>Baki / Udhaar (उधार):</span>
                <span>₹{(grandTotal - (amountPaidInput.trim() === '' ? grandTotal : Math.max(0, Number(amountPaidInput)))).toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>

          {checkoutError && (
            <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{checkoutError}</span>
            </div>
          )}

          <button
            onClick={handleCheckout}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3.5 rounded-2xl font-extrabold text-sm shadow-lg transition flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Complete Checkout & Print / PDF / WhatsApp</span>
          </button>

        </div>

      </div>

      {/* Invoice Print / PDF / WhatsApp Modal (A4 & Thermal Dual Size) */}
      {printedInvoice && (
        <InvoicePreviewModal
          invoice={printedInvoice}
          tenant={activeTenant}
          onClose={() => setPrintedInvoice(null)}
        />
      )}

    </div>
  );
};
