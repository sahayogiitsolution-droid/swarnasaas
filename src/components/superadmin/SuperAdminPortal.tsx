import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Tenant, TenantPlan } from '../../types';
import { 
  Building2, Users, DollarSign, FileText, Plus, 
  CheckCircle2, PauseCircle, ArrowRight, ShieldCheck, 
  MapPin, Phone, Calendar 
} from 'lucide-react';
import { DeviceImageUpload } from '../common/DeviceImageUpload';

export const SuperAdminPortal: React.FC = () => {
  const { tenants, setTenants, invoices, setActiveTenantId, setMode } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);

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

  // SaaS Metrics calculation
  const totalShops = tenants.length;
  const activeShops = tenants.filter(t => t.status === 'active').length;
  const totalInvoices = invoices.length;

  // Approximate monthly recurring revenue (MRR) based on plan tiers
  const planPricing: Record<TenantPlan, number> = {
    'Basic Catalog': 1499,
    'Pro POS + ERP': 3999,
    'Enterprise': 8999
  };
  const mrr = tenants
    .filter(t => t.status === 'active')
    .reduce((acc, t) => acc + (planPricing[t.planTier] || 3999), 0);

  const handleToggleStatus = (id: string) => {
    setTenants(prev => prev.map(t => {
      if (t.id === id) {
        return { ...t, status: t.status === 'active' ? 'paused' : 'active' };
      }
      return t;
    }));
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newCity) return;

    const finalPhone = newPhone.trim() ? (newPhone.startsWith('+91') ? newPhone : `+91 ${newPhone}`) : '+91 98000 00000';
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
      logo: newLogo || 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=150&auto=format&fit=crop&q=80',
      bannerHeadline: `${newName} - Exclusive Fine Jewellery`,
      bannerSubtitle: 'BIS 916 Hallmarked Gold & Certified Diamonds',
      bannerOffer: 'Grand Opening Special Offers Available',
      primaryColor: '#B45309'
    };

    setTenants(prev => [newTenant, ...prev]);
    setShowAddModal(false);
    // Reset form
    setNewName('');
    setNewOwner('');
    setNewPhone('');
    setNewCity('');
    setNewGstin('');
  };

  const handleManageShop = (tenantId: string, targetMode: 'customer_front' | 'shop_erp') => {
    setActiveTenantId(tenantId);
    setMode(targetMode);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 bg-[#FAF7F2] min-h-screen">
      
      {/* Title & Action */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-amber-600/20">
        <div>
          <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm mb-1">
            <ShieldCheck className="w-4 h-4" />
            SwarnaCloud SaaS Master Control
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Super Admin & Tenant Fleet
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage multi-tenant jewelry SaaS subscriptions, billing plans, and merchant access control.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md transition"
        >
          <Plus className="w-4 h-4" />
          Onboard New Jewelry Shop
        </button>
      </div>

      {/* SaaS Dashboard Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Jewelry Shops</span>
            <Building2 className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{activeShops} <span className="text-sm font-normal text-slate-400">/ {totalShops}</span></div>
          <div className="text-xs text-emerald-600 font-medium mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> All tenants fully operational
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Monthly Recurring Revenue</span>
            <DollarSign className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">₹{mrr.toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-500 mt-2">Across SaaS subscription tiers</div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total System Invoices</span>
            <FileText className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{totalInvoices}</div>
          <div className="text-xs text-slate-500 mt-2">GST & estimate bills generated</div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Platform Health</span>
            <Users className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600">99.9%</div>
          <div className="text-xs text-slate-500 mt-2">Cloud database & PWA sync online</div>
        </div>
      </div>

      {/* Tenants Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-lg">Registered Jewelry Shops Fleet</h2>
          <span className="text-xs text-slate-500 font-medium">Showing all {totalShops} SaaS tenants</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Shop Name & Owner</th>
                <th className="py-3.5 px-6">Location</th>
                <th className="py-3.5 px-6">Plan Tier</th>
                <th className="py-3.5 px-6">GSTIN & License</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenants.map(tenant => (
                <tr key={tenant.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <img 
                        src={tenant.logo} 
                        alt={tenant.name} 
                        className="w-10 h-10 rounded-xl object-cover border border-amber-500/30 shadow-sm" 
                      />
                      <div>
                        <div className="font-bold text-slate-900">{tenant.name}</div>
                        <div className="text-xs text-slate-500">{tenant.ownerName} • {tenant.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{tenant.city}, {tenant.state}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      tenant.planTier === 'Enterprise' ? 'bg-purple-100 text-purple-700' :
                      tenant.planTier === 'Pro POS + ERP' ? 'bg-amber-100 text-amber-800' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {tenant.planTier}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-mono text-xs text-slate-600">
                    <div>{tenant.gstin}</div>
                    <div className="text-slate-400">Hallmark: {tenant.hallmarkLicense}</div>
                  </td>
                  <td className="py-4 px-6">
                    <button
                      onClick={() => handleToggleStatus(tenant.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                        tenant.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      }`}
                    >
                      {tenant.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Active
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-rose-600" />
                          Paused (Renewal Due)
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleManageShop(tenant.id, 'customer_front')}
                        className="bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                      >
                        Storefront
                      </button>
                      <button
                        onClick={() => handleManageShop(tenant.id, 'shop_erp')}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition"
                      >
                        ERP <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Tenant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Onboard New Jewelry Shop</h3>
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Surat Diamond Palace"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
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
                    onChange={e => setNewOwner(e.target.value)}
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
                      onChange={e => setNewPhone(e.target.value)}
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
                    onChange={e => setNewCity(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">State</label>
                  <input 
                    type="text" 
                    value={newState}
                    onChange={e => setNewState(e.target.value)}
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
                    onChange={e => setNewGstin(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">BIS Hallmark License</label>
                  <input 
                    type="text" 
                    placeholder="HM/C-12345"
                    value={newHallmark}
                    onChange={e => setNewHallmark(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subscription Plan</label>
                  <select
                    value={newPlan}
                    onChange={e => setNewPlan(e.target.value as TenantPlan)}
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
                    onChange={e => setNewValidTill(e.target.value)}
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
