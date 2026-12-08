import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { Landmark, Plus, Printer, CheckCircle2, X } from 'lucide-react';

export const GirviTab: React.FC = () => {
  const { activeTenant, girviLoans, addGirviLoan, releaseGirviLoan, lang } = useStore();
  const t = translations[lang];

  const tenantGirvi = girviLoans.filter(g => g.tenantId === activeTenant.id);

  const [showModal, setShowModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressId, setAddressId] = useState('');
  const [ornamentDesc, setOrnamentDesc] = useState('');
  const [grossWeight, setGrossWeight] = useState<number>(30);
  const [netWeight, setNetWeight] = useState<number>(28);
  const [goldValuation, setGoldValuation] = useState<number>(180000);
  const [principalLoan, setPrincipalLoan] = useState<number>(120000);
  const [monthlyInterestRate, setMonthlyInterestRate] = useState<number>(1.5);
  const [packetNo, setPacketNo] = useState('PKT-105');

  const handleCreateLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !principalLoan) return;
    const finalPhone = phone.trim() ? (phone.startsWith('+91') ? phone : `+91 ${phone}`) : '+91 98000 00000';
    addGirviLoan({
      tenantId: activeTenant.id,
      customerName,
      phone: finalPhone,
      addressId: addressId || 'Aadhar: XXXX-XXXX-0000',
      ornamentDesc: ornamentDesc || 'Gold Ornaments',
      grossWeight: Number(grossWeight),
      netWeight: Number(netWeight),
      goldValuation: Number(goldValuation),
      principalLoan: Number(principalLoan),
      monthlyInterestRate: Number(monthlyInterestRate),
      packetNo
    });
    setShowModal(false);
    setCustomerName('');
    setOrnamentDesc('');
  };

  return (
    <div className="space-y-8">
      
      {/* Header & Action */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-600" />
            Girvi / Gold Loan Register (Pawn Broking)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Manage pawn loans, safe locker packets, live monthly interest calculations, and ornament releases.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {t.newLoan}
        </button>
      </div>

      {/* Girvi Loans Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">{t.activeLoans}</h3>
          <span className="text-xs text-slate-500 font-medium">{tenantGirvi.length} active pawn entries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Loan No & Packet</th>
                <th className="py-3.5 px-6">Customer & ID</th>
                <th className="py-3.5 px-6">Ornament & Weight</th>
                <th className="py-3.5 px-6">Principal Loan (₹)</th>
                <th className="py-3.5 px-6">Interest Rate</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantGirvi.map(loan => (
                <tr key={loan.id} className="hover:bg-slate-50">
                  <td className="py-4 px-6">
                    <div className="font-bold text-amber-800 font-mono">{loan.loanNo}</div>
                    <div className="text-xs text-slate-500 font-semibold">Packet: {loan.packetNo}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900">{loan.customerName}</div>
                    <div className="text-xs text-slate-400">{loan.phone} • {loan.addressId}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-semibold text-slate-800">{loan.ornamentDesc}</div>
                    <div className="text-xs text-slate-500 font-mono">Net Wt: {loan.netWeight}g (Val: ₹{loan.goldValuation.toLocaleString('en-IN')})</div>
                  </td>
                  <td className="py-4 px-6 font-mono font-extrabold text-slate-900">
                    ₹{loan.principalLoan.toLocaleString('en-IN')}
                  </td>
                  <td className="py-4 px-6 font-mono text-xs">
                    {loan.monthlyInterestRate}% per month
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      loan.status === 'active' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {loan.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    {loan.status === 'active' && (
                      <button
                        onClick={() => releaseGirviLoan(loan.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow transition"
                      >
                        Release (Jama-Chhutti)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Girvi Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">New Girvi Pawn Loan Entry</h3>
            <form onSubmit={handleCreateLoan} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number *</label>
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Aadhar / ID Ref</label>
                  <input 
                    type="text" 
                    placeholder="Aadhar: 4412..."
                    value={addressId}
                    onChange={e => setAddressId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Safe Packet / Locker No</label>
                  <input 
                    type="text" 
                    value={packetNo}
                    onChange={e => setPacketNo(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Ornament Description</label>
                <input 
                  type="text" 
                  placeholder="e.g. Gold Bangle Pair"
                  value={ornamentDesc}
                  onChange={e => setOrnamentDesc(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gross Wt (g)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={grossWeight}
                    onChange={e => setGrossWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Net Wt (g)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={netWeight}
                    onChange={e => setNetWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gold Valuation (₹)</label>
                  <input 
                    type="number" 
                    value={goldValuation}
                    onChange={e => setGoldValuation(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Principal Loan Given (₹)</label>
                  <input 
                    type="number" 
                    required
                    value={principalLoan}
                    onChange={e => setPrincipalLoan(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm font-bold text-amber-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Interest Rate (%)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={monthlyInterestRate}
                    onChange={e => setMonthlyInterestRate(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl font-mono text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-xl text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold shadow">Save Girvi Loan Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
