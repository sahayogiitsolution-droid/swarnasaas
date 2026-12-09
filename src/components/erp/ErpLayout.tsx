import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Invoice } from '../../types';
import { translations } from '../../i18n';
import { 
  LayoutDashboard, Package, Calculator, Wrench, Coins, BookOpen, 
  Landmark, Users, FileSpreadsheet, Store, ShieldCheck, Wifi, WifiOff, LogOut,
  PauseCircle, CheckCircle2, Lock
} from 'lucide-react';
import { sanitizeSafeUrl } from '../../utils/securityGuard';

import { ShopDashboardTab } from './ShopDashboardTab';
import { InventoryRatesTab } from './InventoryRatesTab';
import { PosBillingTab } from './PosBillingTab';
import { KarigarTab } from './KarigarTab';
import { KittyTab } from './KittyTab';
import { KhataTab } from './KhataTab';
import { GirviTab } from './GirviTab';
import { LeadsTab } from './LeadsTab';
import { AccountsErpTab } from './AccountsErpTab';
import { WhatsAppNotifications } from './WhatsAppNotifications';

export const ErpLayout: React.FC = () => {
  const {
    activeTenant, tenants, setActiveTenantId, toggleTenantStatus,
    lang, setMode, openAdminLogin, isSuperAdminAuthenticated,
    isOnline, setIsOnline, offlineQueue, logoutAuth
  } = useStore();
  const t = translations[lang];

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  const handleStartEditInvoice = (inv: Invoice) => {
    setEditingInvoice(inv);
    setActiveTab('pos');
  };

  const tabs = [
    { id: 'dashboard', label: 'Shop Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: t.inventory, icon: Package },
    { id: 'pos', label: t.posBilling, icon: Calculator },
    { id: 'karigar', label: t.karigarHisab, icon: Wrench },
    { id: 'kitty', label: t.goldKitty, icon: Coins },
    { id: 'khata', label: t.customerKhata, icon: BookOpen },
    { id: 'girvi', label: t.girviRegister, icon: Landmark },
    { id: 'leads', label: t.customerLeads, icon: Users },
    { id: 'accounts', label: t.accountsErp, icon: FileSpreadsheet },
  ];

  if (activeTenant.status === 'paused' && !isSuperAdminAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-[#FAF7F2]">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 text-center shadow-xl border border-rose-200 space-y-5">
          <div className="bg-rose-100 text-rose-600 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Account On Hold</h2>
          <p className="text-slate-600 text-sm">
            <b>{activeTenant.name}</b> ka ERP portal Super Admin dwara temporarily Hold par rakha gaya hai. Activation ke liye support se sampark karein.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => openAdminLogin('super_admin')}
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-amber-300 py-2.5 px-4 rounded-xl font-bold text-xs shadow transition"
            >
              Super Admin Login
            </button>
            <button
              onClick={logoutAuth}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 px-4 rounded-xl font-bold text-xs transition"
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-slate-900 pb-16">
      
      {/* Super Admin Live Control Strip */}
      {isSuperAdminAuthenticated && (
        <div className="bg-amber-950 text-amber-100 border-b border-amber-500/30">
          <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-lg font-bold border border-amber-400/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                Super Admin Control Mode
              </span>
              <span className="text-amber-200/80 hidden sm:inline">Switch Client ERP:</span>
              <select
                value={activeTenant.id}
                onChange={(e) => setActiveTenantId(e.target.value)}
                className="bg-slate-900 text-amber-100 border border-amber-500/40 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none"
              >
                {tenants.map((shop) => (
                  <option key={shop.id} value={shop.id}>
                    {shop.name} ({shop.city}) {shop.status === 'paused' ? '• [ON HOLD]' : '• [ACTIVE]'}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleTenantStatus(activeTenant.id)}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition ${
                  activeTenant.status === 'active'
                    ? 'bg-rose-900/70 hover:bg-rose-800 text-rose-200 border border-rose-500/40'
                    : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                }`}
              >
                {activeTenant.status === 'active' ? (
                  <>
                    <PauseCircle className="w-3.5 h-3.5" />
                    <span>Put on Hold</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Activate Client</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setMode('super_admin')}
                className="bg-amber-600 hover:bg-amber-500 text-white px-2.5 py-1 rounded-lg font-bold transition"
              >
                Back to Super Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ERP Header Bar */}
      <div className="bg-slate-900 text-slate-100 border-b border-amber-600/30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {(() => {
              const safeLogo = sanitizeSafeUrl(activeTenant.logo, { allowDataImage: true });
              return safeLogo ? (
                <img src={safeLogo} alt={activeTenant.name} className="w-12 h-12 rounded-xl object-cover border border-amber-500 shadow shrink-0" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-amber-600/20 border border-amber-500 flex items-center justify-center text-amber-300 shadow shrink-0">
                  <Store className="w-6 h-6" />
                </div>
              );
            })()}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white">{activeTenant.name}</h1>
                <span className="bg-amber-600/30 text-amber-300 text-xs px-2 py-0.5 rounded border border-amber-500/20">
                  Merchant ERP Portal
                </span>
                {activeTenant.status === 'paused' && (
                  <span className="bg-rose-600/30 text-rose-300 text-xs px-2 py-0.5 rounded border border-rose-500/30 font-semibold">
                    ON HOLD
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400">
                GSTIN: {activeTenant.gstin} • {activeTenant.city}, {activeTenant.state}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <WhatsAppNotifications />
            <button
              onClick={() => setIsOnline(!isOnline)}
              title="Toggle Online / Offline PWA Mode"
              className={`px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition whitespace-nowrap ${
                isOnline
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-600/40 hover:bg-emerald-900/60'
                  : 'bg-rose-950/60 text-rose-400 border-rose-600/40 hover:bg-rose-900/60'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                  <span>Offline {offlineQueue.length > 0 && `(${offlineQueue.length})`}</span>
                </>
              )}
            </button>
            <button
              onClick={() => (isSuperAdminAuthenticated ? setMode('super_admin') : openAdminLogin('super_admin'))}
              className="bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSuperAdminAuthenticated ? 'Super Admin Portal' : 'Super Admin Login'}</span>
            </button>
            <button
              onClick={() => setMode('customer_front')}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition whitespace-nowrap"
            >
              <Store className="w-4 h-4" />
              <span>Storefront</span>
            </button>
            <button
              onClick={logoutAuth}
              className="bg-rose-950/70 hover:bg-rose-900 text-rose-300 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-rose-700/40 transition whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Sub-bar */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none">
            {tabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                    isActive
                      ? 'bg-amber-700 text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="max-w-7xl mx-auto px-4 mt-6">
        {activeTab === 'dashboard' && (
          <ShopDashboardTab
            onNavigateTab={t => setActiveTab(t)}
            onEditInvoice={handleStartEditInvoice}
          />
        )}
        {activeTab === 'inventory' && <InventoryRatesTab />}
        {activeTab === 'pos' && (
          <PosBillingTab
            editingInvoice={editingInvoice}
            onSelectEditInvoice={handleStartEditInvoice}
            onCancelEdit={() => setEditingInvoice(null)}
          />
        )}
        {activeTab === 'karigar' && <KarigarTab />}
        {activeTab === 'kitty' && <KittyTab />}
        {activeTab === 'khata' && <KhataTab />}
        {activeTab === 'girvi' && <GirviTab />}
        {activeTab === 'leads' && <LeadsTab />}
        {activeTab === 'accounts' && (
          <AccountsErpTab onEditInvoice={handleStartEditInvoice} />
        )}
      </div>

    </div>
  );
};
