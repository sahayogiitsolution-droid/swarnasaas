import React from 'react';
import { useStore } from '../context/StoreContext';
import { translations } from '../i18n';
import { 
  Crown, Store, ShieldAlert, Wifi, WifiOff, Globe, 
  RotateCcw, ShoppingBag, ChevronDown 
} from 'lucide-react';

interface HeaderProps {
  onOpenBag?: () => void;
  bagCount?: number;
}

export const Header: React.FC<HeaderProps> = ({ onOpenBag, bagCount = 0 }) => {
  const { 
    mode, setMode, 
    activeTenantId, setActiveTenantId, tenants, activeTenant,
    lang, setLang, 
    isOnline, setIsOnline, offlineQueue, 
    resetDemoData 
  } = useStore();

  const t = translations[lang];

  return (
    <header className="bg-slate-900 text-slate-100 sticky top-0 z-50 shadow-md border-b border-amber-600/30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
        
        {/* Brand & Active Shop */}
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-amber-500 to-amber-700 p-2 rounded-xl text-white shadow-md">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-wide bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500 bg-clip-text text-transparent">
                SwarnaCloud
              </span>
              <span className="text-xs bg-amber-600/30 text-amber-300 px-2 py-0.5 rounded ml-2 font-mono border border-amber-500/20">
                SaaS ERP
              </span>
            </div>
          </div>

          {/* Tenant Selector (if not in super admin) */}
          {mode !== 'super_admin' && (
            <div className="relative flex items-center gap-2 bg-slate-800/90 border border-slate-700 rounded-xl px-2.5 py-1.5 shadow">
              <img 
                src={activeTenant.logo} 
                alt="" 
                className="w-6 h-6 rounded-lg object-cover border border-amber-500/50 shrink-0" 
              />
              <select 
                value={activeTenantId}
                onChange={(e) => setActiveTenantId(e.target.value)}
                className="bg-transparent text-xs font-bold text-amber-100 focus:outline-none cursor-pointer pr-5 appearance-none"
              >
                {tenants.map(t => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                    {t.name} ({t.city})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
            </div>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700">
          <button
            onClick={() => setMode('super_admin')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              mode === 'super_admin' 
                ? 'bg-amber-600 text-white shadow' 
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {t.superAdmin}
          </button>

          <button
            onClick={() => setMode('customer_front')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              mode === 'customer_front' 
                ? 'bg-amber-600 text-white shadow' 
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            {t.customerStore}
          </button>

          <button
            onClick={() => setMode('shop_erp')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              mode === 'shop_erp' 
                ? 'bg-amber-600 text-white shadow' 
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            {t.shopErp}
          </button>
        </div>

        {/* Utilities & PWA Simulators */}
        <div className="flex items-center gap-3">
          {/* Customer Bag Button (only in customer store) */}
          {mode === 'customer_front' && onOpenBag && (
            <button
              onClick={onOpenBag}
              className="relative bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition shadow"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
              {bagCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
                  {bagCount}
                </span>
              )}
            </button>
          )}

          {/* Network Simulator Toggle */}
          <button
            onClick={() => setIsOnline(!isOnline)}
            title="Toggle Online / Offline PWA Simulator"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
              isOnline 
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-600/40 hover:bg-emerald-900/60' 
                : 'bg-rose-950/60 text-rose-400 border-rose-600/40 hover:bg-rose-900/60'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                <span>Offline {offlineQueue.length > 0 && `(${offlineQueue.length})`}</span>
              </>
            )}
          </button>

          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-700 transition"
            title="Switch Language (EN / हिंदी)"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'हिंदी' : 'English'}
          </button>

          {/* Reset Demo Data */}
          <button
            onClick={() => {
              if (window.confirm("Reset all SaaS demo data and restore initial mock records?")) {
                resetDemoData();
              }
            }}
            title={t.resetDemo}
            className="bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 p-1.5 rounded-lg border border-slate-700 hover:border-rose-800 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  );
};
