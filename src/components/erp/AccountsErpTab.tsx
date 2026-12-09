import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Invoice } from '../../types';
import { translations } from '../../i18n';
import { 
  FileSpreadsheet, Download, Printer, 
  Code2, Store, Edit, Trash2, CheckCircle2 
} from 'lucide-react';
import { DeviceImageUpload } from '../common/DeviceImageUpload';
import { InvoicePreviewModal } from './InvoicePreviewModal';

interface AccountsErpTabProps {
  onEditInvoice?: (inv: Invoice) => void;
}

export const AccountsErpTab: React.FC<AccountsErpTabProps> = ({ onEditInvoice }) => {
  const { 
    activeTenant, setTenants, invoices, deleteInvoice, erpConfig, updateErpConfig, lang 
  } = useStore();
  const t = translations[lang];

  // Branding editor state
  const [shopName, setShopName] = useState(activeTenant.name);
  const [whatsapp, setWhatsapp] = useState(activeTenant.whatsapp);
  const [logo, setLogo] = useState(activeTenant.logo);
  const [headline, setHeadline] = useState(activeTenant.bannerHeadline);
  const [subtitle, setSubtitle] = useState(activeTenant.bannerSubtitle);
  const [offer, setOffer] = useState(activeTenant.bannerOffer);

  // ERP config state
  const currentErp = erpConfig[activeTenant.id] || {
    tenantId: activeTenant.id,
    targetErp: 'tally',
    voucherPrefix: 'SMJ/26-27/',
    webhookUrl: 'https://api.swarnacloud.in/webhook/tally-sync',
    ledgerSales: 'Sales - Gold Ornaments (916)',
    ledgerCgst: 'Output CGST @ 1.5%',
    ledgerSgst: 'Output SGST @ 1.5%',
    ledgerOldGold: 'Old Gold URD Purchase Clearing',
    ledgerKarigar: 'Karigar Metal Control A/c',
    ledgerKitty: 'Gold Kitty Saving Liability',
    ledgerGirvi: 'Girvi Loan Principal Advance'
  };

  const [targetErp, setTargetErp] = useState(currentErp.targetErp);
  const [voucherPrefix, setVoucherPrefix] = useState(currentErp.voucherPrefix);
  const [webhookUrl, setWebhookUrl] = useState(currentErp.webhookUrl);

  const [inspectorInvoice, setInspectorInvoice] = useState<any | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brandingSavedMsg, setBrandingSavedMsg] = useState<string | null>(null);
  const [erpSavedMsg, setErpSavedMsg] = useState<string | null>(null);

  const tenantInvoices = invoices.filter(inv => inv.tenantId === activeTenant.id);
  const totalSales = tenantInvoices.reduce((acc, inv) => acc + inv.grandTotal, 0);

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedWa = whatsapp.trim().replace(/[^0-9]/g, '');
    const finalWa = cleanedWa.startsWith('91') ? cleanedWa : `91${cleanedWa}`;
    setTenants(prev => prev.map(t => t.id === activeTenant.id ? {
      ...t,
      name: shopName,
      whatsapp: finalWa,
      logo,
      bannerHeadline: headline,
      bannerSubtitle: subtitle,
      bannerOffer: offer
    } : t));
    setBrandingSavedMsg("Storefront branding and promotional banners updated successfully!");
    window.setTimeout(() => setBrandingSavedMsg(null), 4000);
  };

  const handleSaveErp = (e: React.FormEvent) => {
    e.preventDefault();
    updateErpConfig({
      ...currentErp,
      targetErp,
      voucherPrefix,
      webhookUrl
    });
    setErpSavedMsg("ERP ledger mapping and synchronization parameters saved successfully!");
    window.setTimeout(() => setErpSavedMsg(null), 4000);
  };

  // Export handlers
  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportTallyXml = () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
        ${tenantInvoices.map(inv => `
        <TENDERVOUCHER>
          <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
          <DATE>${inv.date.replace(/-/g, '')}</DATE>
          <PARTYLEDGERNAME>${inv.customerName}</PARTYLEDGERNAME>
          <VOUCHERNUMBER>${inv.invoiceNo}</VOUCHERNUMBER>
          <AMOUNT>${inv.grandTotal}</AMOUNT>
        </TENDERVOUCHER>`).join('')}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
    downloadFile(xml, `${activeTenant.name}_Tally_Export.xml`, 'application/xml');
  };

  const exportGstr1Json = () => {
    const json = JSON.stringify({
      gstin: activeTenant.gstin,
      period: "12-2026",
      b2b: tenantInvoices.filter(i => i.customerGstin).map(i => ({
        inum: i.invoiceNo,
        idt: i.date,
        ctin: i.customerGstin,
        val: i.grandTotal,
        items: i.items.map(it => ({ item: it.name, val: it.total }))
      })),
      b2cs: tenantInvoices.filter(i => !i.customerGstin).map(i => ({
        inum: i.invoiceNo,
        idt: i.date,
        val: i.grandTotal
      }))
    }, null, 2);
    downloadFile(json, `${activeTenant.name}_GSTR1.json`, 'application/json');
  };

  const exportCsv = () => {
    const csv = ['InvoiceNo,Date,CustomerName,Phone,Type,GrandTotal,PaymentMode',
      ...tenantInvoices.map(i => `"${i.invoiceNo}","${i.date}","${i.customerName}","${i.customerPhone}","${i.type}",${i.grandTotal},"${i.paymentMode}"`)
    ].join('\n');
    downloadFile(csv, `${activeTenant.name}_Sales_Register.csv`, 'text/csv');
  };

  return (
    <div className="space-y-8">
      
      {/* Storefront Branding & Banner Editor */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Store className="w-5 h-5 text-amber-600" />
          Storefront Branding & Promotional Banners
        </h3>
        <form onSubmit={handleSaveBranding} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Name</label>
              <input 
                type="text" 
                value={shopName} 
                onChange={e => setShopName(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Phone No</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-slate-500">+91</span>
                <input 
                  type="text" 
                  value={whatsapp.replace(/^91/, '')} 
                  onChange={e => setWhatsapp(e.target.value)}
                  className="w-full pl-12 pr-3 py-2 border rounded-xl text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <DeviceImageUpload
              value={logo}
              onChange={setLogo}
              label="Shop Brand Logo (Upload from Device / Gallery / Camera)"
              maxDimension={400}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Banner Headline</label>
              <input 
                type="text" 
                value={headline} 
                onChange={e => setHeadline(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Banner Subtitle</label>
              <input 
                type="text" 
                value={subtitle} 
                onChange={e => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Offer Tag</label>
              <input 
                type="text" 
                value={offer} 
                onChange={e => setOffer(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
          </div>

          {brandingSavedMsg && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{brandingSavedMsg}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow">
              Update Storefront Branding
            </button>
          </div>
        </form>
      </div>

      {/* Standalone Accounting & Tax Summary */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-amber-600" />
          Standalone Accounting Reports & Tax Summary (Roznamcha & GSTR-1)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 p-4 rounded-2xl border">
            <div className="text-xs text-slate-500 uppercase font-semibold">Total Revenue Registered</div>
            <div className="text-2xl font-extrabold text-amber-700 font-mono mt-1">₹{totalSales.toLocaleString('en-IN')}</div>
            <div className="text-xs text-slate-400 mt-1">{tenantInvoices.length} invoices generated</div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border">
            <div className="text-xs text-slate-500 uppercase font-semibold">GSTR-1 Tax Summary</div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
              ₹{tenantInvoices.reduce((acc, inv) => acc + inv.cgst + inv.sgst, 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-400 mt-1">CGST + SGST (3% total)</div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border flex flex-col justify-between">
            <div className="text-xs text-slate-500 uppercase font-semibold">One-Click ERP Exports</div>
            <div className="flex gap-2 mt-3">
              <button onClick={exportTallyXml} className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1">
                <Download className="w-3.5 h-3.5" /> Tally XML
              </button>
              <button onClick={exportGstr1Json} className="flex-1 bg-amber-600 hover:bg-amber-700 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1">
                <Download className="w-3.5 h-3.5" /> GSTR-1 JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ERP Integration & Ledger Mapping */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 mb-4">TallyPrime / Marg ERP 9+ / Zoho Books Ledger Mapping</h3>
        <form onSubmit={handleSaveErp} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target ERP Software</label>
              <select
                value={targetErp}
                onChange={e => setTargetErp(e.target.value as any)}
                className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
              >
                <option value="tally">TallyPrime XML Connector</option>
                <option value="marg">Marg ERP 9+</option>
                <option value="busy">Busy Accounting</option>
                <option value="zoho">Zoho Books API</option>
                <option value="standalone">Standalone Built-in</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Voucher Prefix</label>
              <input 
                type="text" 
                value={voucherPrefix} 
                onChange={e => setVoucherPrefix(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Webhook URL / Sync Endpoint</label>
              <input 
                type="text" 
                value={webhookUrl} 
                onChange={e => setWebhookUrl(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm font-mono"
              />
            </div>
          </div>

          {erpSavedMsg && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{erpSavedMsg}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow">
              Save ERP Mapping
            </button>
          </div>
        </form>
      </div>

      {/* Invoice History & ERP Inspector */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Invoice History & {"{JSON}"} ERP Payload Inspector</h3>
          <button onClick={exportCsv} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6">Invoice No</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Customer Name</th>
                <th className="py-3.5 px-6">Type</th>
                <th className="py-3.5 px-6">Grand Total</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tenantInvoices.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="py-4 px-6 font-bold text-amber-800 font-mono">{inv.invoiceNo}</td>
                  <td className="py-4 px-6 text-xs text-slate-500 font-mono">{inv.date}</td>
                  <td className="py-4 px-6 font-bold text-slate-900">{inv.customerName}</td>
                  <td className="py-4 px-6">
                    <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full uppercase">
                      {inv.type}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-mono text-right">
                    <div className="font-extrabold text-slate-900">₹{inv.grandTotal.toLocaleString('en-IN')}</div>
                    {(inv.balanceDue ?? 0) > 0 ? (
                      <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold">
                        Baki: ₹{inv.balanceDue?.toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-600 font-bold">
                        Paid Full
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2 flex-wrap">
                      <button
                        onClick={() => setPreviewInvoice(inv)}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print / PDF / WA
                      </button>
                      {onEditInvoice && (
                        <button
                          onClick={() => onEditInvoice(inv)}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Edit Bill
                        </button>
                      )}
                      {confirmDeleteId === inv.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-xl">
                          <span className="text-[11px] font-bold text-rose-800">Delete?</span>
                          <button
                            type="button"
                            onClick={() => {
                              deleteInvoice(inv.id);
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
                          onClick={() => setConfirmDeleteId(inv.id)}
                          className="bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                      <button
                        onClick={() => setInspectorInvoice(inv)}
                        className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        {"{JSON}"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Payload Inspector Modal */}
      {inspectorInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 text-amber-300 rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-amber-600/40 font-mono text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <span className="font-bold text-sm text-white">ERP Outbound JSON Payload Inspector ({inspectorInvoice.invoiceNo})</span>
              <button onClick={() => setInspectorInvoice(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <pre className="bg-slate-950 p-4 rounded-2xl overflow-x-auto max-h-96 text-emerald-400">
              {JSON.stringify(inspectorInvoice, null, 2)}
            </pre>
            <div className="flex justify-end">
              <button
                onClick={() => setInspectorInvoice(null)}
                className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Print / PDF / WhatsApp Preview Modal */}
      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          tenant={activeTenant}
          onClose={() => setPreviewInvoice(null)}
        />
      )}

    </div>
  );
};
