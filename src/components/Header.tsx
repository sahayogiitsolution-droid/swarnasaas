import React from 'react';
import { useStore } from '../context/StoreContext';
import { 
  Crown, Globe, ShoppingBag, ChevronDown, Store, LogOut 
} from 'lucide-react';
import { PWAInstallButton } from './common/PWAInstallButton';
import { sanitizeSafeUrl } from '../utils/securityGuard';

interface HeaderProps {
  onOpenBag?: () => void;
  bagCount?: number;
}

export const Header: React.FC<HeaderProps> = ({ onOpenBag, bagCount = 0 }) => {
  const { 
    mode, setMode, 
    activeTenantId, setActiveTenantId, lockedTenantId, tenants, activeTenant,
    lang, setLang,
    isSuperAdminAuthenticated, authenticatedShopId,
    logoutAuth
  } = useStore();

  const isTenantLocked = Boolean(lockedTenantId && !isSuperAdminAuthenticated);

  const isLoggedInPanel =
    (mode === 'super_admin' && isSuperAdminAuthenticated) ||
    (mode === 'shop_erp' && (isSuperAdminAuthenticated || authenticatedShopId === activeTenantId));

  return (
    <header className="bg-slate-900 text-slate-100 sticky top-0 z-50 w-full shadow-md border-b border-amber-600/30">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        
        {/* Brand & Active Shop */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0 max-w-full">
          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-gradient-to-br from-amber-500 to-amber-700 p-2 rounded-xl text-white shadow-md">
              <Crown className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-wide bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500 bg-clip-text text-transparent">
              Swarna SaaS ERP
            </span>
          </div>

          {/* Shop Badge / Selector */}
          {mode !== 'super_admin' && (() => {
            const safeLogo = sanitizeSafeUrl(activeTenant.logo, { allowDataImage: true });
            const logoNode = safeLogo ? (
              <img
                src={safeLogo}
                alt={activeTenant.name}
                className="w-6 h-6 rounded-lg object-cover border border-amber-500/50 shrink-0"
              />
            ) : (
              <div className="w-6 h-6 rounded-lg bg-amber-600/25 border border-amber-500/50 flex items-center justify-center text-amber-300 shrink-0">
                <Store className="w-3.5 h-3.5" />
              </div>
            );

            return isTenantLocked ? (
              <div className="flex items-center gap-2 bg-slate-800/90 border border-amber-500/40 rounded-xl px-2.5 py-1.5 shadow max-w-full min-w-0">
                {logoNode}
                <span className="text-xs font-bold text-amber-100 truncate max-w-[180px] sm:max-w-[260px]">
                  {activeTenant.name}
                </span>
              </div>
            ) : (
              <div className="relative flex items-center gap-2 bg-slate-800/90 border border-slate-700 rounded-xl px-2.5 py-1.5 shadow max-w-full min-w-0">
                {logoNode}
                <select 
                  value={activeTenantId}
                  onChange={(e) => setActiveTenantId(e.target.value)}
                  className="bg-transparent text-xs font-bold text-amber-100 focus:outline-none cursor-pointer pr-6 appearance-none max-w-[160px] sm:max-w-[230px] truncate"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                      {t.name} ({t.city})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
              </div>
            );
          })()}
        </div>

        {/* Utilities & PWA Install */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* In-App PWA Install Button */}
          <PWAInstallButton />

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

          {/* Authenticated Navigation Back / Logout (only visible when logged into Admin/Super Admin) */}
          {isLoggedInPanel && (
            <>
              <button
                onClick={() => setMode('customer_front')}
                className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-700 transition whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Storefront</span>
              </button>
              <button
                onClick={logoutAuth}
                className="bg-rose-950/70 hover:bg-rose-900 text-rose-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border border-rose-700/40 transition whitespace-nowrap"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          )}

          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-700 transition whitespace-nowrap"
            title="Switch Language (EN / हिंदी)"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'हिंदी' : 'English'}
          </button>
        </div>

      </div>
    </header>
  );
};
