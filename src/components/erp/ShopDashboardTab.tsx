import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Invoice } from '../../types';
import { 
  LayoutDashboard, TrendingUp, Package, Calculator, 
  Sparkles, BookOpen, Landmark, Users, ArrowRight, ShieldCheck, Edit, Trash2 
} from 'lucide-react';

interface Props {
  onNavigateTab: (tabId: string) => void;
  onEditInvoice?: (inv: Invoice) => void;
}

export const ShopDashboardTab: React.FC<Props> = ({ onNavigateTab, onEditInvoice }) => {
  const { activeTenant, bullionRates, products, invoices, deleteInvoice, khataEntries, girviLoans } = useStore();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const rates = bullionRates[activeTenant.id] || { gold24k: 7450, gold22k: 6850, gold18k: 5650, silver999: 92.5 };
  const tenantProducts = products.filter(p => p.tenantId === activeTenant.id);
  const tenantInvoices = invoices.filter(inv => inv.tenantId === activeTenant.id);
  const tenantKhata = khataEntries.filter(k => k.tenantId === activeTenant.id);
  const tenantGirvi = girviLoans.filter(g => g.tenantId === activeTenant.id && g.status === 'active');

  // Today's stats
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysInvoices = tenantInvoices.filter(inv => inv.date === todayStr);
  const todaysSales = todaysInvoices.reduce((acc, inv) => acc + inv.grandTotal, 0);

  const totalInventoryStock = tenantProducts.reduce((acc, p) => acc + p.stockQty, 0);
  const totalKhataDue = tenantKhata.reduce((acc, k) => acc + k.amountDue, 0);
  const totalGirviPrincipal = tenantGirvi.reduce((acc, g) => acc + g.principalLoan, 0);

  return (
    <div className="space-y-8">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-amber-600/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            {activeTenant.name} • ERP Admin Dashboard
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-serif">
            Welcome back, {activeTenant.ownerName}
          </h1>
          <p className="text-slate-300 text-sm">
            Live bullion rates, daily sales, POS billing, inventory vault, and customer khata status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateTab('pos')}
            className="bg-amber-600 hover:bg-amber-500 text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-lg transition flex items-center gap-2"
          >
            <Calculator className="w-4 h-4" />
            <span>Open POS Billing</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Today's Sales (Roznamcha)</span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">₹{todaysSales.toLocaleString('en-IN')}</div>
          <div className="text-xs text-emerald-600 font-medium mt-2 flex items-center gap-1">
            {todaysInvoices.length} bills generated today
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Live 22K Gold Rate</span>
            <Sparkles className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-amber-700 font-mono">₹{rates.gold22k}/g</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-500">24K: ₹{rates.gold24k}/g</span>
            <button
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-bold text-amber-600 hover:underline"
            >
              Update Rates →
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Inventory Stock Units</span>
            <Package className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">{totalInventoryStock} <span className="text-sm font-normal text-slate-400">units</span></div>
          <div className="text-xs text-slate-500 mt-2">{tenantProducts.length} unique SKUs in vault</div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Khata & Girvi Dues</span>
            <BookOpen className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-rose-600 font-mono">₹{(totalKhataDue + totalGirviPrincipal).toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-500 mt-2">{tenantKhata.length} Khata • {tenantGirvi.length} Girvi Loans</div>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-900 text-base mb-4">Quick ERP Management Shortcuts</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button
            onClick={() => onNavigateTab('inventory')}
            className="p-4 rounded-2xl bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200/80 text-left transition group"
          >
            <Sparkles className="w-6 h-6 text-amber-600 mb-2 group-hover:scale-110 transition" />
            <div className="font-bold text-slate-900 text-sm">Update Gold Rates</div>
            <div className="text-xs text-slate-500 mt-0.5">Edit 24K, 22K, 18K bullion prices</div>
          </button>

          <button
            onClick={() => onNavigateTab('pos')}
            className="p-4 rounded-2xl bg-emerald-50/60 hover:bg-emerald-100/80 border border-emerald-200/80 text-left transition group"
          >
            <Calculator className="w-6 h-6 text-emerald-600 mb-2 group-hover:scale-110 transition" />
            <div className="font-bold text-slate-900 text-sm">Fast POS Billing</div>
            <div className="text-xs text-slate-500 mt-0.5">Generate GST invoices & estimates</div>
          </button>

          <button
            onClick={() => onNavigateTab('khata')}
            className="p-4 rounded-2xl bg-blue-50/60 hover:bg-blue-100/80 border border-blue-200/80 text-left transition group"
          >
            <BookOpen className="w-6 h-6 text-blue-600 mb-2 group-hover:scale-110 transition" />
            <div className="font-bold text-slate-900 text-sm">Customer Khata</div>
            <div className="text-xs text-slate-500 mt-0.5">Track Udhaar & WhatsApp reminders</div>
          </button>

          <button
            onClick={() => onNavigateTab('girvi')}
            className="p-4 rounded-2xl bg-purple-50/60 hover:bg-purple-100/80 border border-purple-200/80 text-left transition group"
          >
            <Landmark className="w-6 h-6 text-purple-600 mb-2 group-hover:scale-110 transition" />
            <div className="font-bold text-slate-900 text-sm">Girvi Gold Loans</div>
            <div className="text-xs text-slate-500 mt-0.5">Manage pawn loans & lock packets</div>
          </button>
        </div>
      </div>

      {/* Recent Invoices Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Recent Invoices Generated</h3>
          <button 
            onClick={() => onNavigateTab('accounts')}
            className="text-xs font-bold text-amber-600 hover:underline flex items-center gap-1"
          >
            View All Sales Register <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Invoice No</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Customer Name & Phone</th>
                <th className="py-3.5 px-6">Type</th>
                <th className="py-3.5 px-6">Payment Mode</th>
                <th className="py-3.5 px-6 text-right">Grand Total (₹)</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantInvoices.slice(0, 5).map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="py-4 px-6 font-bold text-amber-800 font-mono">{inv.invoiceNo}</td>
                  <td className="py-4 px-6 text-xs text-slate-500 font-mono">{inv.date}</td>
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900">{inv.customerName}</div>
                    <div className="text-xs text-slate-400 font-mono">{inv.customerPhone}</div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full uppercase font-semibold">
                      {inv.type}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="bg-amber-50 text-amber-800 text-xs px-2.5 py-1 rounded-full uppercase font-bold border border-amber-200/70">
                      {inv.paymentMode}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right font-mono">
                    <div className="font-extrabold text-slate-900">₹{inv.grandTotal.toLocaleString('en-IN')}</div>
                    {(inv.balanceDue ?? 0) > 0 ? (
                      <div className="text-[10px] text-rose-600 font-bold">Baki: ₹{inv.balanceDue?.toLocaleString('en-IN')}</div>
                    ) : (
                      <div className="text-[10px] text-emerald-600 font-bold">Paid: ₹{(inv.amountPaid ?? inv.grandTotal).toLocaleString('en-IN')}</div>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {onEditInvoice && (
                        <button
                          type="button"
                          onClick={() => onEditInvoice(inv)}
                          className="bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white border border-amber-200 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                      {confirmDeleteId === inv.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                          <span className="text-[10px] font-bold text-rose-800">Delete?</span>
                          <button
                            type="button"
                            onClick={() => {
                              deleteInvoice(inv.id);
                              setConfirmDeleteId(null);
                            }}
                            className="bg-rose-600 text-white px-2 py-0.5 rounded text-[10px] font-bold"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="bg-white text-slate-600 px-2 py-0.5 rounded text-[10px] border"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inv.id)}
                          className="bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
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
      </div>

    </div>
  );
};
