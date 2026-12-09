import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { X, Trash2, ShoppingBag, Calendar, CheckCircle2 } from 'lucide-react';
import { sanitizeSafeUrl } from '../../utils/securityGuard';

interface BagItem {
  product: any;
  quantity: number;
}

interface Props {
  bagItems: BagItem[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
}

export const CustomerBagModal: React.FC<Props> = ({ bagItems, onClose, onRemove, onClear }) => {
  const { lang, activeTenant, addOnlineLead } = useStore();
  const t = translations[lang];

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [actionType, setActionType] = useState<'order' | 'visit_booking'>('order');
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [successSubmitted, setSuccessSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone) return;

    bagItems.forEach(item => {
      addOnlineLead({
        tenantId: activeTenant.id,
        customerName,
        phone: customerPhone.startsWith('+91') ? customerPhone : `+91 ${customerPhone}`,
        type: actionType,
        productSku: item.product.sku,
        productTitle: `${item.product.purity} ${item.product.category}`,
        preferredDate: preferredDate || undefined,
        notes: notes || `${actionType === 'order' ? 'Online Bag Order' : 'Showroom Visit Booking'} with ${item.quantity} item(s)`
      });
    });

    setSuccessSubmitted(true);
    setTimeout(() => {
      onClear();
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative border border-amber-600/30 animate-in fade-in zoom-in duration-200">
        
        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 p-2 rounded-full transition">
          <X className="w-5 h-5 text-slate-700" />
        </button>

        <div className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingBag className="w-6 h-6 text-amber-600" />
            <h2 className="text-xl font-bold text-slate-900">Your Customer Bag & Inquiries</h2>
          </div>

          {successSubmitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto animate-bounce" />
              <h3 className="text-xl font-bold text-slate-900">Successfully Submitted!</h3>
              <p className="text-sm text-slate-500">
                Your request has been routed directly to {activeTenant.name}'s sales team. They will contact you shortly on WhatsApp.
              </p>
            </div>
          ) : bagItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Your bag is currently empty.</p>
              <p className="text-xs text-slate-400 mt-1">Browse our storefront and add jewelry pieces to your bag.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Bag Items */}
              <div className="max-h-60 overflow-y-auto space-y-3 pr-2">
                {bagItems.map(item => (
                  <div key={item.product.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const safeImg = sanitizeSafeUrl(item.product.imageUrl, { allowDataImage: true });
                        return safeImg ? (
                          <img src={safeImg} alt={item.product.sku} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-5 h-5" />
                          </div>
                        );
                      })()}
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{item.product.purity} {item.product.category}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          SKU: {item.product.sku}
                          {item.product.pricingMode === 'fixed_price'
                            ? ` • Fixed MRP ₹${(item.product.fixedPrice || 0).toLocaleString('en-IN')}${item.product.netWeight > 0 ? ` • ${item.product.netWeight}g` : ''}`
                            : ` • ${item.product.netWeight}g${item.product.makingChargeType === 'none' ? ' • Zero Making' : ''}`}
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => onRemove(item.product.id)}
                      className="text-rose-500 hover:text-rose-700 p-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Inquiry Form */}
              <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setActionType('order')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      actionType === 'order' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Submit Online Order
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType('visit_booking')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      actionType === 'visit_booking' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Book Showroom Visit
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name *</label>
                    <input 
                      type="text" 
                      required 
                      placeholder="Full Name"
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Phone *</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs font-bold text-slate-500">+91</span>
                      <input 
                        type="text" 
                        required 
                        placeholder="98000 00000"
                        value={customerPhone}
                        onChange={e => setCustomerPhone(e.target.value)}
                        className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {actionType === 'visit_booking' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Visit Date</label>
                    <input 
                      type="date"
                      value={preferredDate}
                      onChange={e => setPreferredDate(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Notes / Customization Request</label>
                  <textarea 
                    rows={2}
                    placeholder="Mention ring size, gemstone preference, etc."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl font-bold text-sm shadow-md transition"
                >
                  {actionType === 'order' ? 'Confirm & Send Order to ' + activeTenant.name : 'Confirm Showroom Visit Booking'}
                </button>
              </form>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
