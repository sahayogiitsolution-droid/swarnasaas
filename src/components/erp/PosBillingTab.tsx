import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, Invoice, InvoiceItem, OldGoldExchange } from '../../types';
import { translations } from '../../i18n';
import { 
  Calculator, Trash2, Printer, AlertCircle, ScanBarcode, Camera, PlusCircle, CheckCircle2, X, Search, Edit, Sparkles 
} from 'lucide-react';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { sanitizeSafeUrl } from '../../utils/securityGuard';

interface PosBillingTabProps {
  editingInvoice?: Invoice | null;
  onSelectEditInvoice?: (inv: Invoice) => void;
  onCancelEdit?: () => void;
}

export const PosBillingTab: React.FC<PosBillingTabProps> = ({
  editingInvoice = null,
  onSelectEditInvoice,
  onCancelEdit,
}) => {
  const { 
    activeTenant, bullionRates, products, invoices,
    kittyMembers, createInvoice, updateInvoice, deleteInvoice, lang 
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
  const [itemSourceTab, setItemSourceTab] = useState<'vault' | 'manual'>('vault');

  // Barcode / HUID / SKU Scanner state
  const [scanInput, setScanInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{ type: 'success' | 'not_found' | 'error'; text: string; unmatchedCode?: string } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  // Manual Custom Product state
  const [manualBillingMode, setManualBillingMode] = useState<'weight_based' | 'fixed_price'>('weight_based');
  const [manualName, setManualName] = useState('');
  const [manualSku, setManualSku] = useState('');
  const [manualPurity, setManualPurity] = useState<'24K' | '22K' | '18K' | '9KT' | 'Silver 999'>('22K');
  const [manualNetWeight, setManualNetWeight] = useState<string>('');
  const [manualRate, setManualRate] = useState<string>(String(rates.gold22k));
  const [manualMakingMode, setManualMakingMode] = useState<'fixed' | 'per_gram' | 'percent' | 'none'>('fixed');
  const [manualMakingVal, setManualMakingVal] = useState<string>('');
  const [manualStoneCharges, setManualStoneCharges] = useState<string>('');
  const [manualFixedPrice, setManualFixedPrice] = useState<string>('');
  const [manualError, setManualError] = useState<string | null>(null);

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
  const [localEditingInvoice, setLocalEditingInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteInvId, setConfirmDeleteInvId] = useState<string | null>(null);

  const activeEditInvoice = editingInvoice || localEditingInvoice;

  const tenantProducts = products.filter(p => p.tenantId === activeTenant.id);
  const tenantInvoices = invoices.filter(inv => inv.tenantId === activeTenant.id);
  const tenantKittyMembers = kittyMembers.filter(k => k.tenantId === activeTenant.id && k.status !== 'redeemed');

  const getRateForPurity = (purity: string): number => {
    if (purity === '24K') return rates.gold24k;
    if (purity === '18K') return rates.gold18k;
    if (purity === '9KT') return rates.gold9kt;
    if (purity === 'Silver 999') return rates.silver999;
    return rates.gold22k;
  };

  useEffect(() => {
    setManualRate(String(getRateForPurity(manualPurity)));
  }, [manualPurity, activeTenant.id, rates.gold24k, rates.gold22k, rates.gold18k, rates.gold9kt, rates.silver999]);

  // Populate POS form when editing an existing invoice
  useEffect(() => {
    if (!activeEditInvoice) return;
    setBillType(activeEditInvoice.type);
    setCustomerName(activeEditInvoice.customerName || '');
    setCustomerPhone((activeEditInvoice.customerPhone || '').replace(/^\+91\s*/, ''));
    setCustomerGstin(activeEditInvoice.customerGstin || '');
    setCustomerPan(activeEditInvoice.customerPan || '');
    setPaymentMode(activeEditInvoice.paymentMode || 'upi');
    setSelectedItems(activeEditInvoice.items.map((item) => ({ ...item })));
    setDiscountMode('amount');
    setDiscountInput(activeEditInvoice.discount > 0 ? String(activeEditInvoice.discount) : '');
    setAmountPaidInput(
      activeEditInvoice.amountPaid !== undefined ? String(activeEditInvoice.amountPaid) : ''
    );
    if (activeEditInvoice.oldGoldExchange) {
      setEnableOldGold(true);
      setOldGoldPurity(activeEditInvoice.oldGoldExchange.purity);
      setOldGoldGross(activeEditInvoice.oldGoldExchange.grossWeight);
      setOldGoldDustPct(activeEditInvoice.oldGoldExchange.dustDeductionPercent);
      setOldGoldRate(activeEditInvoice.oldGoldExchange.ratePerGram);
    } else {
      setEnableOldGold(false);
      setOldGoldGross(0);
    }
    setCheckoutError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeEditInvoice?.id]);

  const resetPosForm = () => {
    setSelectedItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerGstin('');
    setCustomerPan('');
    setAmountPaidInput('');
    setDiscountInput('');
    setEnableOldGold(false);
    setOldGoldGross(0);
    setSelectedKittyMemberId('');
    setCheckoutError(null);
  };

  const handleCancelEdit = () => {
    setLocalEditingInvoice(null);
    onCancelEdit?.();
    resetPosForm();
  };

  const stopCameraScanner = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleAddItem = (prod: Product) => {
    if (prod.pricingMode === 'fixed_price') {
      const fixedAmt = Math.round(prod.fixedPrice || prod.stoneCharges || 0);
      const newItem: InvoiceItem = {
        productId: prod.id,
        sku: prod.sku,
        name: `${prod.purity} ${prod.category}`,
        purity: prod.purity,
        netWeight: prod.netWeight,
        rate: 0,
        makingCharge: 0,
        stoneCharges: 0,
        pricingMode: 'fixed_price',
        total: fixedAmt,
      };
      setSelectedItems(prev => [...prev, newItem]);
      return;
    }

    const ratePerGram = getRateForPurity(prod.purity);
    const goldVal = prod.netWeight * ratePerGram;
    const mc =
      prod.makingChargeType === 'none'
        ? 0
        : prod.makingChargeType === 'percent'
        ? Math.round((goldVal * prod.makingChargeValue) / 100)
        : Math.round(prod.netWeight * prod.makingChargeValue);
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
      pricingMode: 'weight_based',
      total: Math.round(total)
    };

    setSelectedItems(prev => [...prev, newItem]);
  };

  const processScannedCode = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const lower = code.toLowerCase();

    const matched = tenantProducts.find(
      (p) =>
        p.barcode.trim().toLowerCase() === lower ||
        p.sku.trim().toLowerCase() === lower ||
        p.huid.trim().toLowerCase() === lower
    );

    if (matched) {
      handleAddItem(matched);
      setScanInput('');
      setScanFeedback({
        type: 'success',
        text: `Added: ${matched.purity} ${matched.category} (${matched.sku} • ${matched.netWeight}g)`,
      });
    } else {
      setScanFeedback({
        type: 'not_found',
        text: `Code "${code}" inventory me nahi mila.`,
        unmatchedCode: code,
      });
    }
  };

  const startCameraScanner = async () => {
    setScanFeedback(null);
    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    if (!BarcodeDetectorCtor) {
      setScanFeedback({
        type: 'error',
        text: 'Is browser me Camera Barcode Scanner supported nahi hai — USB/Bluetooth barcode scanner se scan karein ya code type karein.',
      });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanFeedback({
        type: 'error',
        text: 'Camera access available nahi hai (HTTPS ya permission check karein).',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraOpen(true);

      const detector = new BarcodeDetectorCtor({
        formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a', 'upc_e'],
      });

      window.setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play();
        }
      }, 60);

      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            const detectedVal = String(codes[0].rawValue).trim();
            stopCameraScanner();
            setScanInput(detectedVal);
            processScannedCode(detectedVal);
          }
        } catch {
          // Ignore single frame detection error
        }
      }, 350);
    } catch {
      stopCameraScanner();
      setScanFeedback({
        type: 'error',
        text: 'Camera permission deny hui ya camera busy hai. USB scanner ya manual input use karein.',
      });
    }
  };

  const handleSwitchToManualWithCode = (code: string) => {
    setManualSku(code);
    setItemSourceTab('manual');
    setScanFeedback(null);
  };

  const manualNetWtNum = Math.max(0, Number(manualNetWeight) || 0);
  const manualRateNum = Math.max(0, Number(manualRate) || 0);
  const manualMakingRaw = Math.max(0, Number(manualMakingVal) || 0);
  const manualGoldVal = manualNetWtNum * manualRateNum;
  const manualMakingAmount =
    manualBillingMode === 'fixed_price' || manualMakingMode === 'none'
      ? 0
      : manualMakingMode === 'per_gram'
      ? Math.round(manualNetWtNum * manualMakingRaw)
      : manualMakingMode === 'percent'
      ? Math.round((manualGoldVal * manualMakingRaw) / 100)
      : Math.round(manualMakingRaw);
  const manualStoneNum = manualBillingMode === 'fixed_price' ? 0 : Math.max(0, Number(manualStoneCharges) || 0);
  const manualFixedPriceNum = Math.max(0, Math.round(Number(manualFixedPrice) || 0));
  const manualPreviewTotal =
    manualBillingMode === 'fixed_price'
      ? manualFixedPriceNum
      : Math.round(manualGoldVal + manualMakingAmount + manualStoneNum);

  const handleAddManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    if (!manualName.trim()) {
      setManualError('Item name / description daalna zaroori hai.');
      return;
    }
    if (manualBillingMode === 'fixed_price') {
      if (manualFixedPriceNum <= 0) {
        setManualError('Fixed price (₹) 0 se zyada hona chahiye.');
        return;
      }
    } else if (manualNetWtNum <= 0) {
      setManualError('Weight-based item ke liye Net weight (grams) 0 se zyada daalein (ya Fixed Price mode chunein).');
      return;
    }

    const generatedSku = manualSku.trim() || `MAN-${Math.floor(100 + Math.random() * 900)}`;
    const newItem: InvoiceItem = {
      productId: `manual-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sku: generatedSku,
      name: manualName.trim(),
      purity: manualPurity,
      netWeight: Number(manualNetWtNum.toFixed(2)),
      rate: manualBillingMode === 'fixed_price' ? 0 : manualRateNum,
      makingCharge: manualMakingAmount,
      stoneCharges: manualStoneNum,
      pricingMode: manualBillingMode,
      total: manualPreviewTotal,
    };

    setSelectedItems((prev) => [...prev, newItem]);
    setManualName('');
    setManualSku('');
    setManualNetWeight('');
    setManualMakingVal('');
    setManualStoneCharges('');
    setManualFixedPrice('');
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCartItem = (
    index: number,
    field: 'rate' | 'makingCharge' | 'stoneCharges' | 'netWeight' | 'total',
    val: number
  ) => {
    setSelectedItems(prev => prev.map((item, idx) => {
      if (idx !== index) return item;
      if (field === 'total' && item.pricingMode === 'fixed_price') {
        return { ...item, total: Math.max(0, Math.round(val)) };
      }
      const updated = { ...item, [field]: val };
      if (updated.pricingMode === 'fixed_price') {
        return updated;
      }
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

  const panAlertRequired = grandTotal > 200000 && !customerPan.trim();

  const handleCheckout = () => {
    setCheckoutError(null);
    if (selectedItems.length === 0) {
      setCheckoutError("Please add at least one jewelry item to the POS cart.");
      return;
    }
    const finalCustomerName = customerName.trim() || "Walk-in Customer";
    const rawPhone = customerPhone.trim() || "9999999999";
    const finalCustomerPhone = rawPhone.startsWith('+91') ? rawPhone : `+91 ${rawPhone}`;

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

    if (activeEditInvoice) {
      const updatedInv: Invoice = {
        ...activeEditInvoice,
        type: billType,
        customerName: finalCustomerName,
        customerPhone: finalCustomerPhone,
        customerGstin: customerGstin || undefined,
        customerPan: customerPan || undefined,
        items: selectedItems,
        oldGoldExchange: oldGoldExchangeObj,
        kittyRedemptionAmount: kittyValue > 0 ? kittyValue : activeEditInvoice.kittyRedemptionAmount,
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
      };
      updateInvoice(updatedInv);
      setPrintedInvoice(updatedInv);
      setLocalEditingInvoice(null);
      onCancelEdit?.();
      resetPosForm();
      return;
    }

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
    resetPosForm();
  };

  return (
    <div className="space-y-8">
      {activeEditInvoice && (
        <div className="bg-amber-900 text-amber-50 p-4 rounded-2xl shadow-md border border-amber-500/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Edit className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-sm font-extrabold">
                Editing Bill: <span className="font-mono text-amber-300">{activeEditInvoice.invoiceNo}</span>
              </div>
              <div className="text-xs text-amber-200">
                Items, weights, rates, discount ya customer details badal kar "Update Bill" par click karein.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelEdit}
            className="bg-white/15 hover:bg-white/25 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Cancel Edit</span>
          </button>
        </div>
      )}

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

        {/* Barcode Scanner + Inventory Vault / Manual Item Switcher */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
          {/* Quick Barcode / SKU / HUID Scan Bar */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
                <ScanBarcode className="w-4 h-4" />
                <span>Barcode / HUID / SKU Scanner</span>
              </div>
              <span className="text-[11px] text-slate-400">
                USB/Bluetooth scanner se scan karein ya Camera use karein
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processScannedCode(scanInput);
              }}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2"
            >
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Scan Barcode (e.g. 890...), HUID ya SKU..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm font-mono text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-extrabold transition shrink-0"
              >
                Scan / Add
              </button>
              <button
                type="button"
                onClick={cameraOpen ? stopCameraScanner : startCameraScanner}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${
                  cameraOpen
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                }`}
              >
                {cameraOpen ? <X className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span>{cameraOpen ? 'Close Cam' : 'Camera Scan'}</span>
              </button>
            </form>

            {cameraOpen && (
              <div className="relative rounded-xl overflow-hidden border border-amber-500/40 bg-black max-h-56 flex items-center justify-center">
                <video ref={videoRef} playsInline muted className="w-full max-h-56 object-cover" />
                <div className="absolute bottom-2 inset-x-0 text-center">
                  <span className="bg-slate-950/80 text-amber-300 text-[11px] font-semibold px-3 py-1 rounded-full">
                    Barcode / QR camera ke saamne rakhein...
                  </span>
                </div>
              </div>
            )}

            {scanFeedback && (
              <div
                className={`p-2.5 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 ${
                  scanFeedback.type === 'success'
                    ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                    : scanFeedback.type === 'not_found'
                    ? 'bg-amber-950/80 border border-amber-500/50 text-amber-200'
                    : 'bg-rose-950/80 border border-rose-500/50 text-rose-200'
                }`}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  {scanFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  {scanFeedback.text}
                </span>
                {scanFeedback.unmatchedCode && (
                  <button
                    type="button"
                    onClick={() => handleSwitchToManualWithCode(scanFeedback.unmatchedCode!)}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1 rounded-lg text-[11px] font-extrabold transition"
                  >
                    + Manual Item me Add Karein
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Toggle between Inventory Vault & Manual Custom Product */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h3 className="font-bold text-slate-900 text-base">
              {itemSourceTab === 'vault' ? 'Select Item from Inventory Vault' : 'Add Manual / Custom Product to Bill'}
            </h3>
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setItemSourceTab('vault')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  itemSourceTab === 'vault' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inventory Vault ({tenantProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setItemSourceTab('manual')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 ${
                  itemSourceTab === 'manual' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Manual Product</span>
              </button>
            </div>
          </div>

          {itemSourceTab === 'vault' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-[320px] overflow-y-auto pr-1">
              {tenantProducts.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleAddItem(p)}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 hover:border-amber-500 bg-slate-50 hover:bg-amber-50/40 text-left transition group"
                >
                  {(() => {
                    const safeImg = sanitizeSafeUrl(p.imageUrl, { allowDataImage: true });
                    return safeImg ? (
                      <img src={safeImg} alt={p.sku} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                    );
                  })()}
                  <div className="overflow-hidden">
                    <div className="font-bold text-slate-900 text-xs truncate">{p.purity} {p.category}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">
                      SKU: {p.sku} • {p.pricingMode === 'fixed_price' ? `MRP ₹${(p.fixedPrice || 0).toLocaleString('en-IN')}` : `${p.netWeight}g`}
                    </div>
                    {(p.pricingMode === 'fixed_price' || p.makingChargeType === 'none' || p.makingChargeValue === 0) ? (
                      <div className="text-[10px] font-bold text-emerald-700 truncate">Zero Making</div>
                    ) : (
                      <div className="text-[10px] text-slate-400 font-mono truncate">Bar: {p.barcode}</div>
                    )}
                    <div className="text-xs font-extrabold text-amber-700 mt-0.5">+ Add to Cart</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={handleAddManualItem} className="bg-amber-50/50 border border-amber-200/80 rounded-2xl p-4 space-y-4">
              {/* Manual Billing Mode: Weight Based vs Fixed Price */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-amber-200">
                <span className="text-xs font-bold text-slate-700">Billing Style:</span>
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setManualBillingMode('weight_based')}
                    className={`px-3 py-1 rounded-md transition ${
                      manualBillingMode === 'weight_based' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Weight Based (With / No Making)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualBillingMode('fixed_price')}
                    className={`px-3 py-1 rounded-md transition ${
                      manualBillingMode === 'fixed_price' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Fixed Price / MRP (No Making)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name / Design *</label>
                  <input
                    type="text"
                    required
                    placeholder={
                      manualBillingMode === 'fixed_price'
                        ? 'e.g. Silver Ganesh Idol / Fashion Gift Set / Stone Mala'
                        : 'e.g. 24K 10g Gold Coin / Silver Coin / Plain Gold Chain'
                    }
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Barcode / SKU Tag (Optional)</label>
                  <input
                    type="text"
                    placeholder="Auto (e.g. MAN-101)"
                    value={manualSku}
                    onChange={(e) => setManualSku(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {manualBillingMode === 'fixed_price' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category / Purity Tag</label>
                    <select
                      value={manualPurity}
                      onChange={(e) => setManualPurity(e.target.value as typeof manualPurity)}
                      className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="24K">24K</option>
                      <option value="22K">22K</option>
                      <option value="18K">18K</option>
                      <option value="9KT">9KT</option>
                      <option value="Silver 999">Silver 999</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (g) — Optional</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0 (if by piece)"
                      value={manualNetWeight}
                      onChange={(e) => setManualNetWeight(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-emerald-800 mb-1">Fixed Price / MRP (₹) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 2500"
                      value={manualFixedPrice}
                      onChange={(e) => setManualFixedPrice(e.target.value)}
                      className="w-full px-3 py-2 border border-emerald-400 rounded-xl text-sm font-mono font-bold text-emerald-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Purity</label>
                      <select
                        value={manualPurity}
                        onChange={(e) => setManualPurity(e.target.value as typeof manualPurity)}
                        className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="24K">24K</option>
                        <option value="22K">22K</option>
                        <option value="18K">18K</option>
                        <option value="9KT">9KT</option>
                        <option value="Silver 999">Silver 999</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Net Weight (g) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        placeholder="e.g. 10.00"
                        value={manualNetWeight}
                        onChange={(e) => setManualNetWeight(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Rate (₹/g)</label>
                      <input
                        type="number"
                        min="0"
                        value={manualRate}
                        onChange={(e) => setManualRate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Stone / Extra (₹)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={manualStoneCharges}
                        onChange={(e) => setManualStoneCharges(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                {manualBillingMode === 'weight_based' ? (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-xs font-semibold text-slate-700">Making Charge</label>
                      <div className="inline-flex bg-white border rounded-lg p-0.5 text-[10px] font-bold">
                        {(['fixed', 'per_gram', 'percent', 'none'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setManualMakingMode(m);
                              if (m === 'none') setManualMakingVal('');
                            }}
                            className={`px-2 py-0.5 rounded ${
                              manualMakingMode === m
                                ? m === 'none'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-amber-600 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            {m === 'fixed' ? '₹ Fixed' : m === 'per_gram' ? '₹/g' : m === 'percent' ? '%' : 'No Making'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      disabled={manualMakingMode === 'none'}
                      placeholder={
                        manualMakingMode === 'none'
                          ? '₹0 (Bina Making Charge)'
                          : manualMakingMode === 'fixed'
                          ? 'Total Making ₹ (e.g. 2500)'
                          : manualMakingMode === 'per_gram'
                          ? 'Making ₹ per gram (e.g. 600)'
                          : 'Making % (e.g. 12)'
                      }
                      value={manualMakingMode === 'none' ? '' : manualMakingVal}
                      onChange={(e) => setManualMakingVal(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm font-mono bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded-xl text-xs font-semibold text-emerald-800">
                    Fixed Price / MRP mode me Making Charge automatic ₹0 rahega.
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-amber-200">
                  <div className="text-xs">
                    <div className="text-slate-500">Item Total Preview</div>
                    <div className="font-mono font-extrabold text-amber-800 text-base">
                      ₹{manualPreviewTotal.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold shadow transition flex items-center gap-1.5 shrink-0"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Add to Bill</span>
                  </button>
                </div>
              </div>

              {manualError && (
                <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                  {manualError}
                </div>
              )}
            </form>
          )}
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
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-4">SKU / Item</th>
                    <th className="py-3 px-4">Purity &amp; Net Wt</th>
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
                            min="0"
                            value={item.netWeight}
                            onChange={e => handleUpdateCartItem(idx, 'netWeight', Number(e.target.value))}
                            className="w-16 px-1.5 py-0.5 border rounded font-bold text-amber-800 bg-white focus:ring-1 focus:ring-amber-500"
                            title="Edit Net Weight"
                          />
                          <span>g</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 space-y-1.5">
                        {item.pricingMode === 'fixed_price' ? (
                          <div className="space-y-1">
                            <span className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">
                              Fixed Price • Zero Making
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 w-10">MRP:</span>
                              <div className="relative flex items-center">
                                <span className="absolute left-1.5 text-[10px] text-slate-400">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.total}
                                  onChange={e => handleUpdateCartItem(idx, 'total', Number(e.target.value))}
                                  className="w-24 pl-4 pr-1 py-0.5 border rounded font-bold text-emerald-700 bg-white focus:ring-1 focus:ring-emerald-500"
                                  title="Edit Fixed Item Price"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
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
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <div className="font-extrabold text-slate-900 text-sm">
                          ₹{item.total.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {item.pricingMode === 'fixed_price'
                            ? 'Fixed Piece Rate'
                            : item.makingCharge === 0
                            ? `Zero Making • Metal: ₹${Math.round(item.netWeight * item.rate).toLocaleString('en-IN')}`
                            : `Gold: ₹${Math.round(item.netWeight * item.rate).toLocaleString('en-IN')}`}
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
            </div>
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
                <label className="block text-xs font-semibold text-slate-600 mb-1">PAN Card (Optional)</label>
                <input 
                  type="text" 
                  placeholder="ABCDE1234F (Optional)"
                  value={customerPan}
                  onChange={e => setCustomerPan(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 ${
                    panAlertRequired ? 'border-amber-400 bg-amber-50/40 focus:ring-amber-500' : 'focus:ring-amber-500'
                  }`}
                />
              </div>
            </div>
          )}

          {panAlertRequired && (
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-start gap-2 text-amber-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>Optional: ₹2 Lakh se upar ke bill me PAN Card add kar sakte hain (bina PAN ke bhi billing ho jayegi).</span>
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
            <span>
              {activeEditInvoice
                ? `Update Bill (${activeEditInvoice.invoiceNo}) & Preview / PDF`
                : 'Complete Checkout & Print / PDF / WhatsApp'}
            </span>
          </button>

        </div>

      </div>
      </div>

      {/* Recent Bills Quick Edit / Delete / Reprint Manager */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Recent Generated Bills (Edit / Delete / Reprint)</h3>
            <p className="text-xs text-slate-500">
              Galat bane bill ko yahan se turant Edit karke sudharein ya Delete karein (Stock &amp; Khata auto-adjust hoga).
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
            {tenantInvoices.length} Total Bills
          </span>
        </div>

        {tenantInvoices.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Abhi tak koi bill generate nahi hua hai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-5">Invoice No</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tenantInvoices.slice(0, 10).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-5 font-mono font-bold text-amber-800 whitespace-nowrap">{inv.invoiceNo}</td>
                    <td className="py-3 px-5 font-mono text-xs text-slate-500 whitespace-nowrap">{inv.date}</td>
                    <td className="py-3 px-5">
                      <div className="font-bold text-slate-900">{inv.customerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{inv.customerPhone}</div>
                    </td>
                    <td className="py-3 px-5 text-right font-mono whitespace-nowrap">
                      <div className="font-extrabold text-slate-900">₹{inv.grandTotal.toLocaleString('en-IN')}</div>
                      {(inv.balanceDue ?? 0) > 0 && (
                        <div className="text-[10px] text-rose-600 font-bold">Baki: ₹{inv.balanceDue?.toLocaleString('en-IN')}</div>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPrintedInvoice(inv)}
                          className="bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                          title="Print / PDF / WhatsApp"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectEditInvoice) {
                              onSelectEditInvoice(inv);
                            } else {
                              setLocalEditingInvoice(inv);
                            }
                          }}
                          className="bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white border border-amber-200 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                          title="Edit Bill"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteInvId === inv.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                            <span className="text-[10px] font-bold text-rose-800">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (activeEditInvoice?.id === inv.id) handleCancelEdit();
                                deleteInvoice(inv.id);
                                setConfirmDeleteInvId(null);
                              }}
                              className="bg-rose-600 text-white px-2 py-0.5 rounded text-[10px] font-bold"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInvId(null)}
                              className="bg-white text-slate-600 px-2 py-0.5 rounded text-[10px] border"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteInvId(inv.id)}
                            className="bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                            title="Delete Bill"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
