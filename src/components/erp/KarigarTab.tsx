import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { translations } from '../../i18n';
import { Wrench, Plus, ArrowUpRight, ArrowDownLeft, Printer, ShieldCheck, X } from 'lucide-react';

export const KarigarTab: React.FC = () => {
  const { 
    activeTenant, karigars, addKarigar, 
    karigarTransactions, recordKarigarTx, lang, addProduct 
  } = useStore();
  const t = translations[lang];

  const tenantKarigars = karigars.filter(k => k.tenantId === activeTenant.id);

  // Add Karigar modal
  const [showAddKarigar, setShowAddKarigar] = useState(false);
  const [newKarigarName, setNewKarigarName] = useState('');
  const [newKarigarPhone, setNewKarigarPhone] = useState('');
  const [newKarigarAddress, setNewKarigarAddress] = useState('');

  // Issue / Receive Modal
  const [showTxModal, setShowTxModal] = useState(false);
  const [txType, setTxType] = useState<'issue_gold' | 'receive_ornament'>('issue_gold');
  const [selectedKarigarId, setSelectedKarigarId] = useState(tenantKarigars[0]?.id || '');
  
  // Issue fields
  const [grossWt, setGrossWt] = useState<number>(50);
  const [tunchPercent, setTunchPercent] = useState<number>(99.5);
  
  // Receive fields
  const [ornamentCategory, setOrnamentCategory] = useState('Bangles');
  const [netWt, setNetWt] = useState<number>(48);
  const [wastageAllowed, setWastageAllowed] = useState<number>(8);
  const [mazdooriAmount, setMazdooriAmount] = useState<number>(3500);
  const [notes, setNotes] = useState('');

  const handleCreateKarigar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKarigarName) return;
    const finalPhone = newKarigarPhone.trim() ? (newKarigarPhone.startsWith('+91') ? newKarigarPhone : `+91 ${newKarigarPhone}`) : '+91 98000 00000';
    addKarigar({
      tenantId: activeTenant.id,
      name: newKarigarName,
      phone: finalPhone,
      address: newKarigarAddress || activeTenant.city
    });
    setShowAddKarigar(false);
    setNewKarigarName('');
    setNewKarigarPhone('');
    setNewKarigarAddress('');
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKarigarId) return;

    const pureGoldWt = txType === 'issue_gold' 
      ? Number((grossWt * (tunchPercent / 100)).toFixed(3))
      : Number(netWt + (netWt * (wastageAllowed / 100)));

    recordKarigarTx({
      tenantId: activeTenant.id,
      karigarId: selectedKarigarId,
      type: txType,
      grossWt: Number(grossWt),
      tunchPercent: Number(tunchPercent),
      pureGoldWt,
      wastageAllowed: Number(wastageAllowed),
      mazdooriAmount: Number(mazdooriAmount),
      notes: notes || (txType === 'issue_gold' ? 'Fine gold issued for job work' : 'Finished ornament received')
    });

    // If receive ornament, optionally add to inventory
    if (txType === 'receive_ornament') {
      addProduct({
        tenantId: activeTenant.id,
        sku: `KAR-${Math.floor(1000 + Math.random()*9000)}`,
        barcode: `890${Math.floor(1000000 + Math.random()*9000000)}`,
        huid: `HUID${Math.floor(10000 + Math.random()*90000)}`,
        hsn: '7113',
        category: ornamentCategory,
        purity: '22K',
        grossWeight: Number(netWt * 1.05),
        stoneWeight: 0,
        netWeight: Number(netWt),
        wastagePercent: Number(wastageAllowed),
        makingChargeType: 'per_gram',
        makingChargeValue: Number(mazdooriAmount / netWt),
        stoneCharges: 0,
        stockQty: 1,
        reorderAlert: 1,
        location: 'Counter-1',
        imageUrl: 'https://images.unsplash.com/photo-1611591475270-4b3602526569?w=600&auto=format&fit=crop&q=80'
      });
    }

    setShowTxModal(false);
    setNotes('');
  };

  return (
    <div className="space-y-8">
      
      {/* Top Banner & Action */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-600" />
            Karigar Hisab & Artisan Job-Work (GST Sec 143)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Track fine gold issued (`सोना देना`), pure weight balances, and finished ornament receipts (`गहना जमा`).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddKarigar(true)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl text-xs font-bold transition"
          >
            + Add New Karigar
          </button>
          <button
            onClick={() => setShowTxModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow transition"
          >
            + New Job-Work Entry
          </button>
        </div>
      </div>

      {/* Karigars Ledger Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tenantKarigars.map(karigar => {
          const karigarTxs = karigarTransactions.filter(tx => tx.karigarId === karigar.id);
          return (
            <div key={karigar.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{karigar.name}</h3>
                  <p className="text-xs text-slate-500">{karigar.phone} • {karigar.address}</p>
                </div>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                  Active Artisan
                </span>
              </div>

              {/* Balances */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Fine Gold Balance</div>
                  <div className={`text-lg font-extrabold font-mono ${karigar.fineGoldBalance >= 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {karigar.fineGoldBalance}g {karigar.fineGoldBalance >= 0 ? '(Owes Gold)' : '(Jeweler Owes)'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Mazdoori Balance</div>
                  <div className="text-lg font-extrabold font-mono text-slate-900">
                    ₹{karigar.cashMazdooriBalance.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Recent Txs */}
              <div>
                <div className="text-xs font-bold text-slate-700 mb-2">Recent Job-Work Ledger Transactions:</div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {karigarTxs.length === 0 ? (
                    <div className="text-xs text-slate-400 italic">No transactions recorded yet.</div>
                  ) : (
                    karigarTxs.map(tx => (
                      <div key={tx.id} className="flex items-center justify-between text-xs bg-slate-50/80 p-2.5 rounded-xl border">
                        <div className="flex items-center gap-2">
                          {tx.type === 'issue_gold' ? (
                            <ArrowUpRight className="w-4 h-4 text-amber-600" />
                          ) : (
                            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                          )}
                          <div>
                            <div className="font-bold text-slate-800">
                              {tx.type === 'issue_gold' ? 'Issued Gold (सोना देना)' : 'Received Ornament (गहना जमा)'}
                            </div>
                            <div className="text-[10px] text-slate-400">{tx.date} • {tx.notes}</div>
                          </div>
                        </div>
                        <div className="text-right font-mono font-bold">
                          {tx.type === 'issue_gold' ? `${tx.pureGoldWt}g Pure` : `${tx.pureGoldWt}g Net`}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Add Karigar Modal */}
      {showAddKarigar && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Add New Karigar / Artisan</h3>
            <form onSubmit={handleCreateKarigar} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Artisan Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Ustad Salim"
                  value={newKarigarName}
                  onChange={e => setNewKarigarName(e.target.value)}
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
                    value={newKarigarPhone}
                    onChange={e => setNewKarigarPhone(e.target.value)}
                    className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Workshop Address / Bazaar</label>
                <input 
                  type="text" 
                  placeholder="Sarafa Bazaar"
                  value={newKarigarAddress}
                  onChange={e => setNewKarigarAddress(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAddKarigar(false)} className="px-4 py-2 border rounded-xl text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold shadow">Save Karigar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Job-Work Entry Modal */}
      {showTxModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900">Record Job-Work Entry (GST Sec 143)</h3>
              <button onClick={() => setShowTxModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSaveTx} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Transaction Type</label>
                  <select 
                    value={txType} 
                    onChange={e => setTxType(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                  >
                    <option value="issue_gold">Issue Fine Gold (सोना देना)</option>
                    <option value="receive_ornament">Receive Ornament (गहना जमा)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Select Karigar</label>
                  <select 
                    value={selectedKarigarId} 
                    onChange={e => setSelectedKarigarId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                  >
                    {tenantKarigars.map(k => (
                      <option key={k.id} value={k.id}>{k.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {txType === 'issue_gold' ? (
                <div className="grid grid-cols-2 gap-3 bg-amber-50/50 p-4 rounded-2xl border border-amber-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gross Weight Issued (g)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={grossWt}
                      onChange={e => setGrossWt(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-xl font-mono text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tunch / Purity %</label>
                    <input 
                      type="number" 
                      step="0.1"
                      value={tunchPercent}
                      onChange={e => setTunchPercent(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-xl font-mono text-sm bg-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Ornament Category</label>
                      <select
                        value={ornamentCategory}
                        onChange={e => setOrnamentCategory(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      >
                        <option value="Rings">Rings</option>
                        <option value="Necklace">Necklace</option>
                        <option value="Bangles">Bangles</option>
                        <option value="Earrings">Earrings</option>
                        <option value="Chains">Chains</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Net Weight Received (g)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        value={netWt}
                        onChange={e => setNetWt(Number(e.target.value))}
                        className="w-full px-3 py-2 border rounded-xl font-mono text-sm bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Allowed Wastage (Ghat %)</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={wastageAllowed}
                        onChange={e => setWastageAllowed(Number(e.target.value))}
                        className="w-full px-3 py-2 border rounded-xl font-mono text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mazdoori Cash (₹)</label>
                      <input 
                        type="number" 
                        value={mazdooriAmount}
                        onChange={e => setMazdooriAmount(Number(e.target.value))}
                        className="w-full px-3 py-2 border rounded-xl font-mono text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes / Challan Remarks</label>
                <input 
                  type="text" 
                  placeholder="e.g. For festival stock"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowTxModal(false)} className="px-4 py-2 border rounded-xl text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold shadow">Save & Print Section 143 Challan</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
