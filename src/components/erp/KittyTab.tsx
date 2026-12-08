import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { Coins, Plus, CheckCircle2, Award, Printer, X } from 'lucide-react';

export const KittyTab: React.FC = () => {
  const { 
    activeTenant, kittyMembers, addKittyMember, 
    payKittyInstallment, bullionRates, lang 
  } = useStore();
  const t = translations[lang];

  const rates = bullionRates[activeTenant.id] || { gold22k: 6850 };
  const tenantKitty = kittyMembers.filter(k => k.tenantId === activeTenant.id);

  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [phone, setPhone] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState(5000);
  const [mode, setMode] = useState<'gold_grams' | 'fixed_cash'>('gold_grams');

  const handleEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName || !phone) return;
    const finalPhone = phone.startsWith('+91') ? phone : `+91 ${phone}`;
    addKittyMember({
      tenantId: activeTenant.id,
      memberName,
      phone: finalPhone,
      monthlyAmount: Number(monthlyAmount),
      mode
    });
    setShowEnrollModal(false);
    setMemberName('');
    setPhone('');
  };

  return (
    <div className="space-y-8">
      
      {/* Header & Action */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-600" />
            11+1 Month Gold Kitty Saving Scheme
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Manage customer recurring savings plans locked in 22K gold grams or fixed cash with jeweler bonuses.
          </p>
        </div>
        <button
          onClick={() => setShowEnrollModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Enroll New Kitty Member
        </button>
      </div>

      {/* Kitty Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tenantKitty.map(member => (
          <div key={member.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">{member.memberName}</h3>
                <p className="text-xs text-slate-500">{member.phone} • Joined: {member.joinDate}</p>
              </div>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                member.status === 'matured' ? 'bg-emerald-100 text-emerald-800' :
                member.status === 'redeemed' ? 'bg-slate-100 text-slate-600' :
                'bg-amber-100 text-amber-800'
              }`}>
                {member.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl text-center border">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Monthly Plan</div>
                <div className="font-bold text-slate-900 text-sm">₹{member.monthlyAmount.toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Paid Installments</div>
                <div className="font-bold text-amber-700 text-sm">{member.totalMonthsPaid} / 12</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Accumulated Value</div>
                <div className="font-bold text-slate-900 text-sm">
                  {member.mode === 'gold_grams' ? `${member.goldAccumulatedGrams}g Gold` : `₹${member.cashAccumulated.toLocaleString('en-IN')}`}
                </div>
              </div>
            </div>

            {/* 12-Month Passbook Grid */}
            <div>
              <div className="text-xs font-bold text-slate-700 mb-2">12-Month Passbook Grid:</div>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const isPaid = idx < member.totalMonthsPaid;
                  return (
                    <div 
                      key={idx}
                      className={`py-2 rounded-xl text-center text-xs font-mono font-bold border ${
                        isPaid ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      M{idx + 1}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-between border-t">
              <div className="text-xs text-slate-500">
                Mode: <span className="font-semibold text-slate-800">{member.mode === 'gold_grams' ? '22K Gold Grams Locked' : 'Fixed Cash + Bonus'}</span>
              </div>
              {member.totalMonthsPaid < 12 && member.status === 'active' && (
                <button
                  onClick={() => payKittyInstallment(member.id)}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow transition"
                >
                  Pay Month {member.totalMonthsPaid + 1} Installment
                </button>
              )}
            </div>

          </div>
        ))}
      </div>

      {/* Enroll Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Enroll Gold Kitty Member</h3>
            <form onSubmit={handleEnroll} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Member Full Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Sunita Agarwal"
                  value={memberName}
                  onChange={e => setMemberName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Phone *</label>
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Amount (₹)</label>
                  <select
                    value={monthlyAmount}
                    onChange={e => setMonthlyAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
                  >
                    <option value={1000}>₹1,000 / month</option>
                    <option value={5000}>₹5,000 / month</option>
                    <option value={10000}>₹10,000 / month</option>
                    <option value={25000}>₹25,000 / month</option>
                    <option value={50000}>₹50,000 / month</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kitty Scheme Mode</label>
                  <select
                    value={mode}
                    onChange={e => setMode(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
                  >
                    <option value="gold_grams">22K Gold Grams Locked</option>
                    <option value="fixed_cash">Fixed Cash + Bonus</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setShowEnrollModal(false)} className="px-4 py-2 border rounded-xl text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold shadow">Enroll Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
