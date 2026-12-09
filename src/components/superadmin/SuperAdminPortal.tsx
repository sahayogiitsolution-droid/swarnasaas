import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Tenant, TenantPlan, TenantStatus } from '../../types';
import {
  Building2, Users, DollarSign, FileText, Plus,
  CheckCircle2, PauseCircle, ArrowRight, ShieldCheck,
  MapPin, RotateCcw, LogOut, KeyRound, Eye, EyeOff,
  Copy, Check, SlidersHorizontal, Search, RefreshCw,
  Trash2, Store, Lock, MessageCircle, X, Link2, ExternalLink, PackagePlus
} from 'lucide-react';
import { DeviceImageUpload } from '../common/DeviceImageUpload';
import {
  adminResetShopPasscode,
  listShopAuthStatuses,
  ShopAuthStatus,
} from '../../utils/authClient';
import { sanitizeDigits, sanitizeSafeUrl } from '../../utils/securityGuard';

export const SuperAdminPortal: React.FC = () => {
  const {
    tenants,
    setTenants,
    updateTenant,
    toggleTenantStatus,
    deleteTenant,
    invoices,
    products,
    khataEntries,
    girviLoans,
    setActiveTenantId,
    publicBaseUrl,
    setPublicBaseUrl,
    getTenantShareUrl,
    setMode,
    logoutAuth,
    provisionTenantDemoData,
    syncSwarnaDemoCatalogToAllTenants,
    resetDemoData,
    superAdminToken,
  } = useStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [demoSyncMsg, setDemoSyncMsg] = useState<string | null>(null);

  // Filter / Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');

  // Shop Auth Credential Tracking (metadata only from DB + current-session newly set passcodes)
  const [authStatuses, setAuthStatuses] = useState<Record<string, ShopAuthStatus>>({});
  const [recentPasscodes, setRecentPasscodes] = useState<Record<string, string>>({});
  const [visibleInlinePassId, setVisibleInlinePassId] = useState<string | null>(null);

  // Password Reset & View Modal state
  const [passwordModalTenant, setPasswordModalTenant] = useState<Tenant | null>(null);
  const [newPasscode, setNewPasscode] = useState('');
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [showPasscodeInput, setShowPasscodeInput] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Full Control / Edit Tenant Modal state
  const [controlTenant, setControlTenant] = useState<Tenant | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New tenant form state
  const [newName, setNewName] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('Uttar Pradesh');
  const [newGstin, setNewGstin] = useState('');
  const [newHallmark, setNewHallmark] = useState('');
  const [newPlan, setNewPlan] = useState<TenantPlan>('Pro POS + ERP');
  const [newValidTill, setNewValidTill] = useState('2027-12-31');
  const [newLogo, setNewLogo] = useState('');

  const refreshAuthStatuses = async () => {
    const list = await listShopAuthStatuses(superAdminToken);
    const map: Record<string, ShopAuthStatus> = {};
    for (const item of list) {
      map[item.shopId] = item;
    }
    setAuthStatuses(map);
  };

  useEffect(() => {
    void refreshAuthStatuses();
  }, [superAdminToken]);

  // SaaS Metrics calculation
  const totalShops = tenants.length;
  const activeShops = tenants.filter((t) => t.status === 'active').length;
  const pausedShops = tenants.filter((t) => t.status === 'paused').length;
  const totalInvoices = invoices.length;

  const planPricing: Record<TenantPlan, number> = {
    'Basic Catalog': 1499,
    'Pro POS + ERP': 3999,
    'Enterprise': 8999,
  };
  const mrr = tenants
    .filter((t) => t.status === 'active')
    .reduce((acc, t) => acc + (planPricing[t.planTier] || 3999), 0);

  const filteredTenants = tenants.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newCity) return;

    const finalPhone = newPhone.trim()
      ? newPhone.startsWith('+91')
        ? newPhone
        : `+91 ${newPhone}`
      : '+91 98000 00000';
    const finalWa = newWhatsapp.trim() ? newWhatsapp.replace(/[^0-9]/g, '') : '919800000000';

    const newTenant: Tenant = {
      id: 'tenant-' + Date.now(),
      name: newName,
      ownerName: newOwner || 'Proprietor',
      phone: finalPhone,
      whatsapp: finalWa.startsWith('91') ? finalWa : `91${finalWa}`,
      city: newCity,
      state: newState,
      gstin: newGstin || '09AAAAA0000A1Z5',
      hallmarkLicense: newHallmark || 'HM/C-00000',
      planTier: newPlan,
      validTill: newValidTill,
      status: 'active',
      logo:
        newLogo ||
        'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=150&auto=format&fit=crop&q=80',
      bannerHeadline: `${newName} - Exclusive Fine Jewellery`,
      bannerSubtitle: 'BIS 916 Hallmarked Gold & Certified Diamonds',
      bannerOffer: 'Grand Opening Special Offers Available',
      primaryColor: '#B45309',
    };

    setTenants((prev) => [newTenant, ...prev]);
    provisionTenantDemoData(newTenant);
    setShowAddModal(false);
    setNewName('');
    setNewOwner('');
    setNewPhone('');
    setNewWhatsapp('');
    setNewCity('');
    setNewGstin('');
    setNewHallmark('');
    setNewLogo('');
  };

  const handleManageShop = (tenantId: string, targetMode: 'customer_front' | 'shop_erp') => {
    setActiveTenantId(tenantId);
    setMode(targetMode);
  };

  const openPasswordModal = (tenant: Tenant) => {
    const existingAuth = authStatuses[tenant.id];
    setPasswordModalTenant(tenant);
    setNewPasscode(recentPasscodes[tenant.id] || '');
    setStaffEmailInput(existingAuth?.email || '');
    setShowPasscodeInput(true);
    setPasswordFeedback(null);
  };

  const generateRandomPasscode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    let code = 'SW-';
    for (let i = 0; i < bytes.length; i++) {
      code += chars[bytes[i] % chars.length];
    }
    setNewPasscode(code);
    setShowPasscodeInput(true);
    setPasswordFeedback(null);
  };

  const handleSaveShopPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalTenant) return;
    setPasswordFeedback(null);
    setSavingPassword(true);

    const res = await adminResetShopPasscode(
      passwordModalTenant.id,
      newPasscode,
      staffEmailInput,
      superAdminToken
    );

    setSavingPassword(false);
    if (!res.ok) {
      setPasswordFeedback({ type: 'err', text: res.error || 'Password reset failed.' });
      return;
    }

    setRecentPasscodes((prev) => ({
      ...prev,
      [passwordModalTenant.id]: newPasscode,
    }));
    setAuthStatuses((prev) => ({
      ...prev,
      [passwordModalTenant.id]: {
        roleKey: `shop:${passwordModalTenant.id}`,
        shopId: passwordModalTenant.id,
        isSetup: true,
        email: staffEmailInput.trim().toLowerCase() || undefined,
        updatedAt: res.updatedAt || new Date().toISOString(),
      },
    }));
    setPasswordFeedback({
      type: 'ok',
      text: 'Client portal password reset ho gaya! Ab aap isey view, copy ya WhatsApp par bhej sakte hain.',
    });
  };

  const copyText = (text: string, id: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSaveControlTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!controlTenant) return;
    updateTenant(controlTenant);
    setControlTenant(null);
    setConfirmDeleteId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 bg-[#FAF7F2] min-h-screen">
      {/* Title & Action */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-amber-600/20">
        <div>
          <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm mb-1">
            <ShieldCheck className="w-4 h-4" />
            Swarna SaaS ERP Master Control
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Super Admin & Client ERP Control
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Direct ERP login, client password reset & view, Active/Hold control, aur full tenant management.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md transition"
          >
            <Plus className="w-4 h-4" />
            Onboard Jewelry Shop
          </button>
          <button
            type="button"
            onClick={() => {
              const added = syncSwarnaDemoCatalogToAllTenants();
              setDemoSyncMsg(
                added > 0
                  ? `${added} Swarna Mahal demo products sabhi tenants mein add ho gaye!`
                  : 'Sabhi tenants mein Swarna Mahal demo products pehle se maujood hain.'
              );
              window.setTimeout(() => setDemoSyncMsg(null), 4000);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <PackagePlus className="w-4 h-4" />
            Sync Demo Products (All)
          </button>
          {!confirmResetDemo ? (
            <button
              onClick={() => setConfirmResetDemo(true)}
              className="bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl">
              <span className="text-xs font-semibold text-rose-800">Confirm Reset?</span>
              <button
                onClick={() => {
                  setConfirmResetDemo(false);
                  void resetDemoData();
                }}
                className="bg-rose-600 text-white px-2.5 py-1 rounded-lg text-xs font-bold"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirmResetDemo(false)}
                className="bg-white text-slate-700 px-2 py-1 rounded-lg text-xs font-semibold border"
              >
                No
              </button>
            </div>
          )}
          <button
            onClick={logoutAuth}
            className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {demoSyncMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{demoSyncMsg}</span>
        </div>
      )}

      {/* SaaS Dashboard Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active / Hold Shops</span>
            <Building2 className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">
            {activeShops}{' '}
            <span className="text-sm font-normal text-slate-400">/ {totalShops}</span>
          </div>
          <div className="text-xs font-medium mt-2 flex items-center gap-2">
            <span className="text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {activeShops} Active
            </span>
            {pausedShops > 0 && (
              <span className="text-rose-600 flex items-center gap-1">
                • <PauseCircle className="w-3.5 h-3.5" /> {pausedShops} On Hold
              </span>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Monthly Recurring Revenue</span>
            <DollarSign className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">₹{mrr.toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-500 mt-2">From active SaaS subscriptions</div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total System Invoices</span>
            <FileText className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{totalInvoices}</div>
          <div className="text-xs text-slate-500 mt-2">Across all client ERPs</div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Platform Control</span>
            <Users className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600">Full Access</div>
          <div className="text-xs text-slate-500 mt-2">Direct ERP + Password Reset Ready</div>
        </div>
      </div>

      {/* Tenants Fleet Control Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 text-lg">Client Tenants — Full ERP & Password Control</h2>
              <span className="text-xs text-slate-500 font-medium">
                Showing {filteredTenants.length} of {totalShops} registered jewelry shops
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search shop, owner, city..."
                  className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                {(['all', 'active', 'paused'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      statusFilter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'active' ? 'Active' : 'On Hold'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-amber-900">
              <Link2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Cloudflare / Live Domain URL:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1 max-w-xl">
              <input
                type="url"
                value={publicBaseUrl}
                onChange={(e) => setPublicBaseUrl(e.target.value)}
                placeholder="https://swarnasaas.swarnasaas.workers.dev"
                className="flex-1 min-w-[200px] px-2.5 py-1 bg-white border border-amber-300 rounded-lg font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setPublicBaseUrl('https://swarnasaas.swarnasaas.workers.dev')}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-[11px] font-bold"
              >
                Use Workers URL
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-5">Shop & Owner</th>
                <th className="py-3.5 px-4">Dedicated Shop Link</th>
                <th className="py-3.5 px-4">Plan & Validity</th>
                <th className="py-3.5 px-4">Portal Password</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-5 text-right">Direct Access & Full Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTenants.map((tenant) => {
                const authInfo = authStatuses[tenant.id];
                const sessionPass = recentPasscodes[tenant.id];
                const shopUrl = getTenantShareUrl(tenant.id);
                const shopProductsCount = products.filter((p) => p.tenantId === tenant.id).length;
                const shopInvoicesCount = invoices.filter((i) => i.tenantId === tenant.id).length;

                return (
                  <tr key={tenant.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const safeLogo = sanitizeSafeUrl(tenant.logo, { allowDataImage: true });
                          return safeLogo ? (
                            <img
                              src={safeLogo}
                              alt={tenant.name}
                              className="w-10 h-10 rounded-xl object-cover border border-amber-500/30 shadow-sm shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 border border-amber-500/30 flex items-center justify-center shadow-sm shrink-0">
                              <Store className="w-5 h-5" />
                            </div>
                          );
                        })()}
                        <div>
                          <div className="font-bold text-slate-900">{tenant.name}</div>
                          <div className="text-xs text-slate-500">
                            {tenant.ownerName} • {tenant.phone}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 text-amber-600" />
                              {tenant.city}, {tenant.state}
                            </span>
                            <span>• {shopProductsCount} items</span>
                            <span>• {shopInvoicesCount} bills</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="space-y-1.5 max-w-[230px]">
                        <div
                          title={shopUrl}
                          className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-700"
                        >
                          <Link2 className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="truncate">{shopUrl.replace(/^https?:\/\//, '')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyText(shopUrl, `link-${tenant.id}`)}
                            className="text-[11px] font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200"
                          >
                            {copiedId === `link-${tenant.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>
                          <a
                            href={sanitizeSafeUrl(shopUrl) || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-0.5 bg-slate-50 px-2 py-0.5 rounded border border-slate-200"
                            title="Open dedicated single-shop link in new tab"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          tenant.planTier === 'Enterprise'
                            ? 'bg-purple-100 text-purple-700'
                            : tenant.planTier === 'Pro POS + ERP'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tenant.planTier}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1 font-mono">
                        Valid: {tenant.validTill}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              authInfo?.isSetup
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            <KeyRound className="w-3 h-3" />
                            {authInfo?.isSetup ? 'Passcode Set' : 'Not Set Yet'}
                          </span>
                          <button
                            type="button"
                            onClick={() => openPasswordModal(tenant)}
                            className="text-xs font-bold text-amber-700 hover:text-amber-900 underline"
                          >
                            Reset / View
                          </button>
                        </div>

                        {sessionPass && (
                          <div className="inline-flex items-center gap-1.5 bg-slate-900 text-amber-300 px-2 py-0.5 rounded-md text-[11px] font-mono">
                            <span>
                              {visibleInlinePassId === tenant.id ? sessionPass : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setVisibleInlinePassId(
                                  visibleInlinePassId === tenant.id ? null : tenant.id
                                )
                              }
                              title="Show/Hide Passcode"
                              className="hover:text-white"
                            >
                              {visibleInlinePassId === tenant.id ? (
                                <EyeOff className="w-3 h-3" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyText(sessionPass, tenant.id)}
                              title="Copy Passcode"
                              className="hover:text-white"
                            >
                              {copiedId === tenant.id ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => toggleTenantStatus(tenant.id)}
                        title="Click to toggle Active / Hold"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-xs ${
                          tenant.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-800'
                            : 'bg-rose-100 text-rose-800 hover:bg-emerald-100 hover:text-emerald-800'
                        }`}
                      >
                        {tenant.status === 'active' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>On Hold</span>
                          </>
                        )}
                      </button>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {tenant.status === 'active' ? 'Click to Put on Hold' : 'Click to Activate'}
                      </div>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleManageShop(tenant.id, 'shop_erp')}
                          className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 shadow-sm transition"
                          title="Direct Login to Client ERP without passcode"
                        >
                          <span>Direct ERP</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openPasswordModal(tenant)}
                          className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition"
                          title="View & Reset Client Portal Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Password</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setControlTenant({ ...tenant });
                            setConfirmDeleteId(null);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border border-slate-200 transition"
                          title="Full Client Control (Plan, Validity, Hold, Banner)"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Control</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleManageShop(tenant.id, 'customer_front')}
                          className="bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-800 px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border border-slate-200 transition"
                          title="Open Client Storefront"
                        >
                          <Store className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password View & Reset Modal */}
      {passwordModalTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-500/30 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="bg-slate-900 text-amber-300 p-2 rounded-xl">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Client Portal Password</h3>
                  <p className="text-xs text-slate-500">{passwordModalTenant.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalTenant(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Credential Metadata Info */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status:</span>
                <span
                  className={`font-bold ${
                    authStatuses[passwordModalTenant.id]?.isSetup ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {authStatuses[passwordModalTenant.id]?.isSetup
                    ? 'Active (Encrypted PBKDF2 Hash)'
                    : 'Not Set Yet'}
                </span>
              </div>
              {authStatuses[passwordModalTenant.id]?.updatedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Last Updated:</span>
                  <span className="font-mono text-slate-700">
                    {new Date(authStatuses[passwordModalTenant.id].updatedAt!).toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80 flex items-start gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Security ke liye purana password hashed rehta hai. Naya passcode set ya auto-generate karke yahin se view aur share karein.
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveShopPasscode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Client Staff / Owner Email (Optional Note)
                </label>
                <input
                  type="email"
                  placeholder="owner@jewelshop.com"
                  value={staffEmailInput}
                  onChange={(e) => setStaffEmailInput(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-600">
                    New Portal Passcode / Password *
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPasscode}
                    className="text-xs font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Auto-Generate
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    type={showPasscodeInput ? 'text' : 'password'}
                    required
                    minLength={4}
                    placeholder="Min 4 chars (e.g. SW-9284)"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    className="w-full pl-3 pr-20 py-2.5 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPasscodeInput(!showPasscodeInput)}
                      className="p-1.5 text-slate-500 hover:text-slate-800"
                      title={showPasscodeInput ? 'Hide' : 'Show'}
                    >
                      {showPasscodeInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {newPasscode && (
                      <button
                        type="button"
                        onClick={() => copyText(newPasscode, 'modal-pass')}
                        className="p-1.5 text-slate-500 hover:text-slate-800"
                        title="Copy"
                      >
                        {copiedId === 'modal-pass' ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {passwordFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium border ${
                    passwordFeedback.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow transition disabled:opacity-60"
                >
                  {savingPassword ? 'Saving...' : 'Save & Reset Passcode'}
                </button>
                {recentPasscodes[passwordModalTenant.id] && (
                  <a
                    href={`https://wa.me/${sanitizeDigits(passwordModalTenant.whatsapp)}?text=${encodeURIComponent(
                      `Namaste ${passwordModalTenant.ownerName},\n\nAapke *${passwordModalTenant.name}* ka dedicated Shop & ERP Link aur Login Passcode taiyar hai:\nShop Link: ${getTenantShareUrl(passwordModalTenant.id)}\nPasscode: *${recentPasscodes[passwordModalTenant.id]}*\n\nIs link se sirf aapki hi shop khulegi.\n- Swarna SaaS ERP Admin`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Client ERP & Tenant Control Modal */}
      {controlTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-amber-500/30 space-y-5 my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {(() => {
                  const safeLogo = sanitizeSafeUrl(controlTenant.logo, { allowDataImage: true });
                  return safeLogo ? (
                    <img
                      src={safeLogo}
                      alt={controlTenant.name}
                      className="w-11 h-11 rounded-xl object-cover border border-amber-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 border border-amber-500/40 flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                  );
                })()}
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Full Client ERP Control</h3>
                  <p className="text-xs text-slate-500">
                    {controlTenant.name} • Direct access, Active/Hold control & storefront push
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setControlTenant(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dedicated Single-Shop Link */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-amber-900">Dedicated Client Shop Link (Single-Shop Locked)</div>
                <div className="text-xs font-mono text-slate-700 truncate">
                  {getTenantShareUrl(controlTenant.id)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText(getTenantShareUrl(controlTenant.id), `modal-link-${controlTenant.id}`)}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 shadow-xs"
                >
                  {copiedId === `modal-link-${controlTenant.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <a
                  href={sanitizeSafeUrl(getTenantShareUrl(controlTenant.id)) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Quick Client Snapshot & Direct Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                <div className="text-lg font-extrabold text-slate-900">
                  {products.filter((p) => p.tenantId === controlTenant.id).length}
                </div>
                <div className="text-[11px] text-slate-500">Products</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                <div className="text-lg font-extrabold text-slate-900">
                  {invoices.filter((i) => i.tenantId === controlTenant.id).length}
                </div>
                <div className="text-[11px] text-slate-500">Invoices</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                <div className="text-lg font-extrabold text-slate-900">
                  {khataEntries.filter((k) => k.tenantId === controlTenant.id).length}
                </div>
                <div className="text-[11px] text-slate-500">Khata Entries</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                <div className="text-lg font-extrabold text-slate-900">
                  {girviLoans.filter((g) => g.tenantId === controlTenant.id).length}
                </div>
                <div className="text-[11px] text-slate-500">Girvi Loans</div>
              </div>
            </div>

            <form onSubmit={handleSaveControlTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Name</label>
                  <input
                    type="text"
                    required
                    value={controlTenant.name}
                    onChange={(e) => setControlTenant({ ...controlTenant, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={controlTenant.ownerName}
                    onChange={(e) => setControlTenant({ ...controlTenant, ownerName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={controlTenant.phone}
                    onChange={(e) => setControlTenant({ ...controlTenant, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp (91...)</label>
                  <input
                    type="text"
                    value={controlTenant.whatsapp}
                    onChange={(e) => setControlTenant({ ...controlTenant, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
                  <input
                    type="text"
                    value={controlTenant.city}
                    onChange={(e) => setControlTenant({ ...controlTenant, city: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={controlTenant.gstin}
                    onChange={(e) => setControlTenant({ ...controlTenant, gstin: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subscription Plan</label>
                  <select
                    value={controlTenant.planTier}
                    onChange={(e) =>
                      setControlTenant({ ...controlTenant, planTier: e.target.value as TenantPlan })
                    }
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Basic Catalog">Basic Catalog (₹1,499/mo)</option>
                    <option value="Pro POS + ERP">Pro POS + ERP (₹3,999/mo)</option>
                    <option value="Enterprise">Enterprise (₹8,999/mo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Valid Till</label>
                  <input
                    type="date"
                    value={controlTenant.validTill}
                    onChange={(e) => setControlTenant({ ...controlTenant, validTill: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Active / On Hold Status Push */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-800">Account Access Status</div>
                  <div className="text-[11px] text-slate-500">
                    Hold par dalne se client ka Storefront & Staff ERP login turant lock ho jaata hai.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['active', 'paused'] as TenantStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setControlTenant({ ...controlTenant, status: st })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        controlTenant.status === st
                          ? st === 'active'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st === 'active' ? 'Active' : 'On Hold (Paused)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Push Live Storefront Banner & Offer */}
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold text-amber-900">
                  Storefront Hero Banner & Image (1200 × 400 px • 3:1 Landscape)
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Banner Headline
                  </label>
                  <input
                    type="text"
                    value={controlTenant.bannerHeadline}
                    onChange={(e) => setControlTenant({ ...controlTenant, bannerHeadline: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Banner Subtitle
                  </label>
                  <input
                    type="text"
                    value={controlTenant.bannerSubtitle}
                    onChange={(e) => setControlTenant({ ...controlTenant, bannerSubtitle: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Live Offer / Notice Badge
                  </label>
                  <input
                    type="text"
                    value={controlTenant.bannerOffer}
                    onChange={(e) => setControlTenant({ ...controlTenant, bannerOffer: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <DeviceImageUpload
                  value={controlTenant.bannerImage || ''}
                  onChange={(img) =>
                    setControlTenant({ ...controlTenant, bannerImage: img || undefined })
                  }
                  label="Custom Banner Photo (optional — leave empty for gold theme)"
                  maxDimension={1200}
                  aspectRatio="banner"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateTenant(controlTenant);
                      const id = controlTenant.id;
                      setControlTenant(null);
                      handleManageShop(id, 'shop_erp');
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <span>Open Client ERP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {tenants.length > 1 && (
                    confirmDeleteId === controlTenant.id ? (
                      <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl">
                        <span className="text-[11px] font-bold text-rose-800">Delete?</span>
                        <button
                          type="button"
                          onClick={() => {
                            deleteTenant(controlTenant.id);
                            setControlTenant(null);
                            setConfirmDeleteId(null);
                          }}
                          className="bg-rose-600 text-white px-2 py-0.5 rounded-lg text-[11px] font-bold"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="bg-white text-slate-600 px-2 py-0.5 rounded-lg text-[11px] border"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(controlTenant.id)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 border border-rose-200 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setControlTenant(null)}
                    className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow transition"
                  >
                    Save & Push Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tenant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 my-6">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Onboard New Jewelry Shop</h3>
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Surat Diamond Palace"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Owner Name</label>
                  <input
                    type="text"
                    placeholder="Proprietor Name"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-bold text-slate-500">+91</span>
                    <input
                      type="text"
                      placeholder="98000 00000"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Surat"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">State</label>
                  <input
                    type="text"
                    value={newState}
                    onChange={(e) => setNewState(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    placeholder="24AAAAA0000A1Z5"
                    value={newGstin}
                    onChange={(e) => setNewGstin(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">BIS Hallmark License</label>
                  <input
                    type="text"
                    placeholder="HM/C-12345"
                    value={newHallmark}
                    onChange={(e) => setNewHallmark(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subscription Plan</label>
                  <select
                    value={newPlan}
                    onChange={(e) => setNewPlan(e.target.value as TenantPlan)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Basic Catalog">Basic Catalog (₹1,499/mo)</option>
                    <option value="Pro POS + ERP">Pro POS + ERP (₹3,999/mo)</option>
                    <option value="Enterprise">Enterprise (₹8,999/mo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Valid Till Date</label>
                  <input
                    type="date"
                    value={newValidTill}
                    onChange={(e) => setNewValidTill(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <DeviceImageUpload
                  value={newLogo}
                  onChange={setNewLogo}
                  label="Shop Brand Logo (Upload from Device / Gallery / Camera)"
                  maxDimension={300}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold shadow transition"
                >
                  Provision Tenant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
