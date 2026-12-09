import React from 'react';
import { Product, BullionRates } from '../../types';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { X, ShieldCheck, Award, MessageCircle, ShoppingBag, Tag, Scale, Sparkles } from 'lucide-react';
import { sanitizeDigits, sanitizeSafeUrl } from '../../utils/securityGuard';

interface Props {
  product: Product;
  rates: BullionRates;
  onClose: () => void;
  onAddToCart: (p: Product) => void;
}

export const ProductZoomLightbox: React.FC<Props> = ({ product, rates, onClose, onAddToCart }) => {
  const { lang, activeTenant } = useStore();
  const t = translations[lang];

  // Calculate live dynamic price
  let ratePerGram = rates.gold22k;
  if (product.purity === '24K') ratePerGram = rates.gold24k;
  else if (product.purity === '18K') ratePerGram = rates.gold18k;
  else if (product.purity === '9KT') ratePerGram = rates.gold9kt;
  else if (product.purity === 'Silver 999') ratePerGram = rates.silver999;

  const isFixedPrice = product.pricingMode === 'fixed_price';
  const isZeroMaking = isFixedPrice || product.makingChargeType === 'none';

  const goldValue = isFixedPrice ? 0 : product.netWeight * ratePerGram;
  const fixedBasePrice = isFixedPrice ? product.fixedPrice || 0 : 0;
  const makingCharges = isZeroMaking
    ? 0
    : product.makingChargeType === 'percent'
    ? (goldValue * product.makingChargeValue) / 100
    : product.netWeight * product.makingChargeValue;
  const stoneCharges = product.stoneCharges;
  const subtotal = (isFixedPrice ? fixedBasePrice : goldValue + makingCharges) + stoneCharges;
  const gst = subtotal * 0.03;
  const grandTotal = Math.round(subtotal + gst);

  const whatsappMessage = encodeURIComponent(
    `Hello *${activeTenant.name}*,\nI am interested in this item:\n\n*${product.category}:* ${product.sku}\n*Purity:* ${product.purity}\n${product.netWeight > 0 ? `*Net Wt:* ${product.netWeight}g\n` : ''}${isFixedPrice ? `*Pricing:* Fixed MRP (Zero Making)\n` : isZeroMaking ? `*Making:* Zero Making Charge\n` : ''}${product.huid ? `*HUID:* ${product.huid}\n` : ''}*Live Price:* ₹${grandTotal.toLocaleString('en-IN')}\n\nPlease share availability and booking details.`
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl relative border border-amber-600/30 animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-slate-900/60 hover:bg-slate-900 text-white p-2 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          
          {/* High-res Image */}
          <div className="relative bg-slate-100 flex items-center justify-center p-6 min-h-[350px]">
            {(() => {
              const safeImg = sanitizeSafeUrl(product.imageUrl, { allowDataImage: true });
              return safeImg ? (
                <img 
                  src={safeImg} 
                  alt={product.sku}
                  className="w-full h-full max-h-[450px] object-cover rounded-2xl shadow-md"
                />
              ) : (
                <div className="w-full h-72 rounded-2xl bg-gradient-to-br from-amber-50 to-slate-100 flex items-center justify-center text-amber-500 shadow-inner">
                  <Sparkles className="w-16 h-16 opacity-60" />
                </div>
              );
            })()}
            <div className="absolute bottom-6 left-6 bg-slate-900/80 backdrop-blur text-amber-300 px-3 py-1.5 rounded-xl text-xs font-mono flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>BIS 916 Hallmark • HUID: {product.huid}</span>
            </div>
          </div>

          {/* Details & Price Breakup */}
          <div className="p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-full uppercase">
                  {product.category}
                </span>
                <span className="bg-slate-100 text-slate-700 text-xs font-mono px-2.5 py-1 rounded-full">
                  {product.purity === 'Silver 999' ? 'Silver 999' : `${product.purity} Gold`}
                </span>
                <span className="text-slate-400 text-xs font-mono">SKU: {product.sku}</span>
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-4">
                {product.purity} {product.category}
              </h2>

              {/* Weight Breakdown */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-200/60 text-center">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Gross Wt</div>
                  <div className="font-bold text-slate-900 text-sm">
                    {product.grossWeight > 0 ? `${product.grossWeight}g` : 'Fixed / Pc'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Stone Wt</div>
                  <div className="font-bold text-slate-900 text-sm">{product.stoneWeight}g</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Net Wt</div>
                  <div className="font-bold text-amber-700 text-sm">
                    {product.netWeight > 0 ? `${product.netWeight}g` : 'Fixed MRP'}
                  </div>
                </div>
              </div>

              {/* Transparent Price Breakup */}
              <div className="space-y-2 mb-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amber-600" /> Transparent Price Breakup
                </h3>
                <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-600/20 space-y-2 text-sm">
                  {isFixedPrice ? (
                    <div className="flex justify-between text-slate-700">
                      <span>Fixed Price / MRP (Zero Making):</span>
                      <span className="font-mono font-semibold">₹{Math.round(fixedBasePrice).toLocaleString('en-IN')}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-slate-700">
                        <span>{product.purity === 'Silver 999' ? 'Silver' : 'Gold'} Value ({product.netWeight}g @ ₹{ratePerGram}/g):</span>
                        <span className="font-mono font-semibold">₹{Math.round(goldValue).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-700">
                        <span>
                          Making Charges (
                          {product.makingChargeType === 'none'
                            ? 'Zero Making'
                            : product.makingChargeType === 'percent'
                            ? `${product.makingChargeValue}%`
                            : `₹${product.makingChargeValue}/g`}
                          ):
                        </span>
                        <span className={`font-mono font-semibold ${isZeroMaking ? 'text-emerald-700' : ''}`}>
                          ₹{Math.round(makingCharges).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </>
                  )}
                  {stoneCharges > 0 && (
                    <div className="flex justify-between text-slate-700">
                      <span>Stone / Diamond Charges:</span>
                      <span className="font-mono font-semibold">₹{stoneCharges.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-700 border-t border-amber-200 pt-1">
                    <span>GST (3%):</span>
                    <span className="font-mono font-semibold">₹{Math.round(gst).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-center text-base font-extrabold text-slate-900 border-t border-amber-300 pt-2">
                    <span>{t.totalPrice}:</span>
                    <span className="font-mono text-xl text-amber-700">₹{grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
              <a
                href={`https://wa.me/${sanitizeDigits(activeTenant.whatsapp)}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-md transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t.askOnWhatsapp}
              </a>
              <button
                onClick={() => {
                  onAddToCart(product);
                  onClose();
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white py-3 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-md transition"
              >
                <ShoppingBag className="w-4 h-4" />
                {t.addBag}
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
