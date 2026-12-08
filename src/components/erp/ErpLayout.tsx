import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { 
  LayoutDashboard, Package, Calculator, Wrench, Coins, BookOpen, 
  Landmark, Users, FileSpreadsheet, Store, Crown 
} from 'lucide-react';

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
  const { activeTenant, lang, setMode } = useStore();
  const t = translations[lang];

  const [activeTab, setActiveTab] = useState<string>('dashboard');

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

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-slate-900 pb-16">
      
      {/* ERP Header Bar */}
      <div className="bg-slate-900 text-slate-100 border-b border-amber-600/30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={activeTenant.logo} alt="" className="w-12 h-12 rounded-xl object-cover border border-amber-500 shadow" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">{activeTenant.name}</h1>
                <span className="bg-amber-600/30 text-amber-300 text-xs px-2 py-0.5 rounded border border-amber-500/20">
                  Merchant ERP Portal
                </span>
              </div>
              <div className="text-xs text-slate-400">
                GSTIN: {activeTenant.gstin} • {activeTenant.city}, {activeTenant.state}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <WhatsAppNotifications />
            <button
              onClick={() => setMode('customer_front')}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
            >
              <Store className="w-4 h-4" />
              <span>View Customer Front Page</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Sub-bar */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-[61px] z-30">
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
        {activeTab === 'dashboard' && <ShopDashboardTab onNavigateTab={t => setActiveTab(t)} />}
        {activeTab === 'inventory' && <InventoryRatesTab />}
        {activeTab === 'pos' && <PosBillingTab />}
        {activeTab === 'karigar' && <KarigarTab />}
        {activeTab === 'kitty' && <KittyTab />}
        {activeTab === 'khata' && <KhataTab />}
        {activeTab === 'girvi' && <GirviTab />}
        {activeTab === 'leads' && <LeadsTab />}
        {activeTab === 'accounts' && <AccountsErpTab />}
      </div>

    </div>
  );
};
