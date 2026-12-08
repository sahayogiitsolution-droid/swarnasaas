import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { BookOpen, Plus, MessageCircle, CheckCircle2, X } from 'lucide-react';

export const KhataTab: React.FC = () => {
  const { activeTenant, khataEntries, addKhataEntry, lang } = useStore();
  const t = translations[lang];

  const tenantKhata = khataEntries.filter(k => k.tenantId === activeTenant.id);

  const [showModal, setShowModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [amountDue, setAmountDue] = useState<number>(10000);
  const [type, setType] = useState<'pos_due' | 'udhaar' | 'advance'>('udhaar');
  const [notes, setNotes] = useState('');

  const handleAddKhata = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !phone) return;
    const finalPhone = phone.startsWith('+91') ? phone : `+91 ${phone}`;
    addKhataEntry({
      tenantId: activeTenant.id,
      customerName,
      phone: finalPhone,
      amountDue: Number(amountDue),
      amountPaid: 0,
      type,
      notes: notes || 'Udhaar Khata credit entry'
    });
    setShowModal(false);
    setCustomerName('');
    setPhone('');
    setNotes('');
  };

  return (
    <div className="space-y-8">
      
      {/* Header & Action */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-600" />
            Customer Khata / Udhaar & Advance Ledger
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Track customer credit, outstanding POS balances, advance deposits, and send 1-click WhatsApp reminders.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Khata Entry
        </button>
      </div>

      {/* Khata Ledger Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Active Customer Credit Ledger</h3>
          <span className="text-xs text-slate-500 font-medium">{tenantKhata.length} accounts recorded</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Customer & Phone</th>
                <th className="py-3.5 px-6">Entry Type</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Notes</th>
                <th className="py-3.5 px-6 text-right">Balance Due (₹)</th>
                <th className="py-3.5 px-6 text-right">WhatsApp Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantKhata.map(entry => {
                const waMsg = encodeURIComponent(
                  `Hello *${entry.customerName}*,\nThis is a friendly reminder from *${activeTenant.name}* regarding your pending Khata balance of *₹${entry.amountDue.toLocaleString('en-IN')}*.\nKindly clear your dues at your earliest convenience. Thank you!`
                );
                return (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{entry.customerName}</div>
                      <div className="text-xs text-slate-400 font-mono">{entry.phone}</div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        entry.type === 'pos_due' ? 'bg-amber-100 text-amber-800' :
                        entry.type === 'udhaar' ? 'bg-rose-100 text-rose-800' :
                        'bg-emerald-100 text-emerald-800'
                      }`}>
                        {entry.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-500 font-mono">{entry.date}</td>
                    <td className="py-4 px-6 text-xs text-slate-600">{entry.notes}</td>
                    <td className="py-4 px-6 text-right font-mono font-extrabold text-rose-600">
                      ₹{entry.amountDue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <a
                        href={`https://wa.me/${entry.phone.replace(/[^0-9]/g, '')}?text=${waMsg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Remind on WhatsApp
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Khata Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Add Khata / Udhaar Entry</h3>
            <form onSubmit={handleAddKhata} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Full Name"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp *</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-bold text-slate-500">+91</span>
                  <input 
                    type="text" 
                    required
                    placeholder="98000 00000"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Amount Due (₹)</label>
                  <input 
                    type="number" 
                    required
                    value={amountDue}
                    onChange={e => setAmountDue(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Entry Type</label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                  >
                    <option value="udhaar">Udhaar Credit</option>
                    <option value="pos_due">POS Bill Unpaid</option>
                    <option value="advance">Advance Deposit</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes / Description</label>
                <input 
                  type="text" 
                  placeholder="e.g. Balance for necklace"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-xl text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold shadow">Save Khata Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
