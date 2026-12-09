import React from 'react';
import { Tenant } from '../../types';
import { decodePublicBillPayload, generateInvoicePdf } from '../../utils/invoicePdf';
import { Download, Printer, FileText, ArrowLeft } from 'lucide-react';

interface PublicBillViewProps {
  encodedBill: string;
}

export const PublicBillView: React.FC<PublicBillViewProps> = ({ encodedBill }) => {
  const payload = decodePublicBillPayload(encodedBill);

  if (!payload) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 text-center shadow-xl border border-amber-500/20 space-y-4">
          <FileText className="w-12 h-12 text-amber-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Invalid or Expired Bill Link</h2>
          <p className="text-sm text-slate-600">
            Ye invoice link adhura ya invalid hai. Kripya shop se naya PDF link maangein.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </a>
        </div>
      </div>
    );
  }

  const { invoice, tenant } = payload;
  const fullTenant: Tenant = {
    ...tenant,
    ownerName: '',
    planTier: 'Pro POS + ERP',
    validTill: '',
    status: 'active',
    logo: '',
    bannerHeadline: '',
    bannerSubtitle: '',
    bannerOffer: '',
    primaryColor: '#B45309',
  };

  const paid = invoice.amountPaid ?? invoice.grandTotal;
  const due = invoice.balanceDue ?? 0;

  const handleDownloadPdf = (size: 'a4' | 'thermal') => {
    const { doc, filename } = generateInvoicePdf(invoice, fullTenant, size);
    doc.save(filename);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border border-amber-500/20">
          <div>
            <div className="text-xs font-bold text-amber-700 uppercase">Digital Jewellery Invoice</div>
            <div className="text-sm font-bold text-slate-900">{invoice.invoiceNo}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadPdf('a4')}
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow"
            >
              <Download className="w-4 h-4" />
              <span>Download A4 PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf('thermal')}
              className="bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow"
            >
              <Download className="w-4 h-4" />
              <span>Thermal PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-slate-200 text-sm">
          <div className="text-center space-y-1 pb-4 border-b">
            <h1 className="font-serif font-extrabold text-2xl text-slate-900">{tenant.name}</h1>
            <p className="text-xs text-slate-500">
              {tenant.city}, {tenant.state} • Ph: {tenant.phone}
            </p>
            <div className="text-[11px] text-slate-400">
              GSTIN: {tenant.gstin} | BIS Hallmark Lic: {tenant.hallmarkLicense}
            </div>
            <div className="font-bold uppercase tracking-widest text-xs text-amber-800 pt-2">
              {invoice.type === 'gst_invoice' ? 'TAX INVOICE' : 'ESTIMATE / QUOTATION'}
            </div>
          </div>

          <div className="py-3 flex justify-between text-xs border-b gap-4">
            <div>
              <div><b>Bill No:</b> {invoice.invoiceNo}</div>
              <div><b>Date:</b> {invoice.date}</div>
            </div>
            <div className="text-right">
              <div><b>Customer:</b> {invoice.customerName}</div>
              <div><b>Phone:</b> {invoice.customerPhone}</div>
            </div>
          </div>

          <div className="py-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="py-2">Item Description</th>
                  <th className="py-2 text-right">Net Wt</th>
                  <th className="py-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-2">
                      <div className="font-bold text-slate-900">{it.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {it.pricingMode === 'fixed_price' ? (
                          <>
                            Fixed Price / MRP (Zero Making)
                            {it.netWeight > 0 ? ` • Wt: ${it.netWeight}g` : ''}
                            {it.stoneCharges > 0 ? ` | Stone: ₹${it.stoneCharges.toLocaleString('en-IN')}` : ''}
                          </>
                        ) : (
                          <>
                            Metal: {it.netWeight}g @ ₹{it.rate.toLocaleString('en-IN')}/g |{' '}
                            {it.makingCharge === 0
                              ? 'Making: ₹0 (Zero Making)'
                              : `Making: ₹${it.makingCharge.toLocaleString('en-IN')}`}
                            {it.stoneCharges > 0 ? ` | Stone: ₹${it.stoneCharges.toLocaleString('en-IN')}` : ''}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-mono">
                      {it.pricingMode === 'fixed_price' && it.netWeight <= 0 ? '1 Pc' : `${it.netWeight}g`}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold">₹{it.total.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t pt-3 space-y-1.5 font-mono text-xs">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₹{invoice.subtotal.toLocaleString('en-IN')}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Discount:</span>
                <span>- ₹{invoice.discount.toLocaleString('en-IN')}</span>
              </div>
            )}
            {invoice.oldGoldExchange && (
              <div className="flex justify-between text-rose-700">
                <span>Old Gold Exchange ({invoice.oldGoldExchange.netWeight}g):</span>
                <span>- ₹{invoice.oldGoldExchange.value.toLocaleString('en-IN')}</span>
              </div>
            )}
            {invoice.kittyRedemptionAmount && invoice.kittyRedemptionAmount > 0 && (
              <div className="flex justify-between text-purple-700">
                <span>Kitty Redemption:</span>
                <span>- ₹{invoice.kittyRedemptionAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            {invoice.type === 'gst_invoice' && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST (1.5%):</span>
                  <span>₹{Math.round(invoice.cgst).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST (1.5%):</span>
                  <span>₹{Math.round(invoice.sgst).toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
            <div className="flex justify-between text-base font-extrabold text-slate-900 border-t pt-2">
              <span>Grand Total:</span>
              <span className="text-amber-700">₹{invoice.grandTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-700 pt-1">
              <span>Paid ({invoice.paymentMode.toUpperCase()}):</span>
              <span className="font-bold text-emerald-700">₹{paid.toLocaleString('en-IN')}</span>
            </div>
            {due > 0 && (
              <div className="flex justify-between text-xs text-rose-700 font-extrabold bg-rose-50 p-2 rounded border border-rose-200">
                <span>Baki / Balance Due:</span>
                <span>₹{due.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
