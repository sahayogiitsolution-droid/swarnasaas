import React from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { Users, CheckCircle2, MessageCircle, ArrowRight } from 'lucide-react';

export const LeadsTab: React.FC = () => {
  const { activeTenant, onlineLeads, updateLeadStatus, lang } = useStore();
  const t = translations[lang];

  const tenantLeads = onlineLeads.filter(l => l.tenantId === activeTenant.id);

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-amber-600" />
          Online Orders & Showroom Visit Bookings
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Inquiries submitted from your white-labeled Kisna-style customer storefront. Follow up and convert to POS bills.
        </p>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Customer Leads Queue</h3>
          <span className="text-xs text-slate-500 font-medium">{tenantLeads.length} total inquiries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Customer & Phone</th>
                <th className="py-3.5 px-6">Inquiry Type</th>
                <th className="py-3.5 px-6">Product / Details</th>
                <th className="py-3.5 px-6">Notes / Date</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantLeads.map(lead => {
                const waUrl = `https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}?text=` + encodeURIComponent(
                  `Hello *${lead.customerName}*,\nThank you for reaching out to *${activeTenant.name}* regarding your inquiry on *${lead.productTitle || 'Jewellery'}*. How can we assist you today?`
                );
                return (
                  <tr key={lead.id} className="hover:bg-slate-50">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{lead.customerName}</div>
                      <div className="text-xs text-slate-400 font-mono">{lead.phone}</div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                        lead.type === 'order' ? 'bg-amber-100 text-amber-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {lead.type === 'order' ? 'Online Bag Order' : 'Visit Booking'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-800">{lead.productTitle || 'General Visit'}</div>
                      <div className="text-xs text-slate-400 font-mono">{lead.productSku || (lead.preferredDate ? `Visit Date: ${lead.preferredDate}` : '')}</div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">
                      <div>{lead.notes}</div>
                      <div className="text-slate-400 font-mono mt-0.5">{lead.date}</div>
                    </td>
                    <td className="py-4 px-6">
                      <select
                        value={lead.status}
                        onChange={e => updateLeadStatus(lead.id, e.target.value as any)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-xl border bg-white ${
                          lead.status === 'new' ? 'text-rose-600 border-rose-300' :
                          lead.status === 'contacted' ? 'text-amber-600 border-amber-300' :
                          'text-emerald-600 border-emerald-300'
                        }`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                      </select>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chat on WhatsApp
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
