import React, { useState } from 'react';
import { Invoice, Tenant } from '../../types';
import { translations } from '../../i18n';
import { useStore } from '../../context/StoreContext';
import { generateInvoicePdf, buildWhatsAppInvoiceMessage } from '../../utils/invoicePdf';
import { Printer, Download, Share2, MessageCircle, X, CheckCircle2, Info } from 'lucide-react';

interface InvoicePreviewModalProps {
  invoice: Invoice;
  tenant: Tenant;
  onClose: () => void;
  initialSize?: 'a4' | 'thermal';
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  tenant,
  onClose,
  initialSize = 'a4'
}) => {
  const { lang } = useStore();
  const t = translations[lang];

  const [printSize, setPrintSize] = useState<'a4' | 'thermal'>(initialSize);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    const { doc, filename } = generateInvoicePdf(invoice, tenant, printSize);
    doc.save(filename);
    setFeedback({
      type: 'success',
      text: `PDF downloaded (${filename})`
    });
  };

  const handleDirectSharePdf = async () => {
    const { doc, filename, file } = generateInvoicePdf(invoice, tenant, printSize);
    const message = buildWhatsAppInvoiceMessage(invoice, tenant);

    const canShareFile =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] });

    if (canShareFile) {
      try {
        await navigator.share({
          title: `${tenant.name} - ${invoice.invoiceNo}`,
          text: message,
          files: [file]
        });
        setFeedback({
          type: 'success',
          text: 'PDF share sheet opened — select WhatsApp to send directly!'
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    // Fallback when Web Share with files isn't supported (e.g., Desktop browser / embedded iframe)
    doc.save(filename);
    setFeedback({
      type: 'info',
      text: `Direct PDF attach is only supported in Mobile/PWA Share Sheet. PDF (${filename}) has been downloaded — attach it in WhatsApp or click "WhatsApp Bill".`
    });
  };

  // Build WhatsApp URL with country code normalization
  const rawDigits = invoice.customerPhone.replace(/[^0-9]/g, '');
  const waPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
  const waMessage = encodeURIComponent(buildWhatsAppInvoiceMessage(invoice, tenant));
  const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${waMessage}` : `https://wa.me/?text=${waMessage}`;

  const handleWhatsAppClick = () => {
    const { doc, filename } = generateInvoicePdf(invoice, tenant, printSize);
    doc.save(filename);
    setFeedback({
      type: 'success',
      text: `PDF (${filename}) downloaded & WhatsApp bill summary opened!`
    });
  };

  const paid = invoice.amountPaid ?? invoice.grandTotal;
  const due = invoice.balanceDue ?? 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative border border-amber-600/30 my-8 space-y-5">

        {/* Top Header Bar (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2">
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full uppercase">
              {invoice.type === 'gst_invoice' ? 'Pakka GST Tax Invoice' : 'Estimate Quotation'}
            </span>
            <span className="text-xs text-slate-500 font-mono">{invoice.invoiceNo}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPrintSize('a4')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  printSize === 'a4' ? 'bg-amber-600 text-white' : 'text-slate-700'
                }`}
              >
                {t.printA4}
              </button>
              <button
                type="button"
                onClick={() => setPrintSize('thermal')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  printSize === 'thermal' ? 'bg-amber-600 text-white' : 'text-slate-700'
                }`}
              >
                {t.printThermal}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1"
              aria-label="Close invoice preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Area */}
        <div
          id="printable-invoice-area"
          className={`bg-white p-6 rounded-2xl border border-slate-200 font-sans ${
            printSize === 'thermal' ? 'thermal-print max-w-[320px] mx-auto text-xs font-mono' : 'text-sm'
          }`}
        >
          {/* Header */}
          <div className="text-center space-y-1 pb-4 border-b">
            <h2 className="font-serif font-extrabold text-xl text-slate-900">{tenant.name}</h2>
            <p className="text-xs text-slate-500">
              {tenant.city}, {tenant.state} • Ph: {tenant.phone}
            </p>
            <div className="text-[10px] text-slate-400">
              GSTIN: {tenant.gstin} | BIS Hallmark Lic: {tenant.hallmarkLicense}
            </div>
            <div className="font-bold uppercase tracking-widest text-xs text-amber-800 pt-2">
              {invoice.type === 'gst_invoice' ? 'TAX INVOICE' : 'ESTIMATE / KACHCHA BILL'}
            </div>
          </div>

          {/* Meta */}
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

          {/* Items Table */}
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
                    <td className="py-2 pr-2">
                      <div className="font-bold text-slate-900">{it.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        Gold: {it.netWeight}g @ ₹{it.rate.toLocaleString('en-IN')}/g = ₹
                        {Math.round(it.netWeight * it.rate).toLocaleString('en-IN')} | Making: ₹
                        {it.makingCharge.toLocaleString('en-IN')}
                        {it.stoneCharges > 0 ? ` | Stone: ₹${it.stoneCharges.toLocaleString('en-IN')}` : ''}
                      </div>
                    </td>
                    <td className="py-2 text-right font-mono">{it.netWeight}g</td>
                    <td className="py-2 text-right font-mono font-bold">₹{it.total.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t pt-3 space-y-1 font-mono text-xs">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₹{invoice.subtotal.toLocaleString('en-IN')}</span>
            </div>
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
            <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t pt-2">
              <span>Grand Total:</span>
              <span className="text-amber-700">₹{invoice.grandTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-700 pt-1">
              <span>Amount Paid / Received (जमा):</span>
              <span className="font-bold text-emerald-700">₹{paid.toLocaleString('en-IN')}</span>
            </div>
            {due > 0 && (
              <div className="flex justify-between text-xs text-rose-700 font-extrabold bg-rose-50 p-1.5 rounded border border-rose-200">
                <span>Baki / Balance Due (उधार बकाया):</span>
                <span>₹{due.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>

          {/* Footer Sign */}
          <div className="mt-8 pt-6 border-t flex justify-between items-end text-[10px] text-slate-500">
            <div>
              Payment Mode: <span className="uppercase font-bold">{invoice.paymentMode}</span>
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800">{tenant.name}</div>
              <div className="mt-6 border-t border-slate-400 pt-1">Authorized Signatory</div>
            </div>
          </div>
        </div>

        {/* Inline Feedback Banner */}
        {feedback && (
          <div
            className={`no-print p-3 rounded-xl border text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Action Buttons (Hidden on Print) */}
        <div className="no-print space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Bill</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDirectSharePdf}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition"
              title="Directly share PDF file via Mobile Share Sheet (Android / iOS PWA)"
            >
              <Share2 className="w-4 h-4" />
              <span>Share PDF</span>
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition"
              title="Downloads PDF & opens customer WhatsApp chat with full itemized bill"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Bill</span>
            </a>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>
              Tip: Mobile par <b>Share PDF</b> se PDF seedhe WhatsApp par attach hota hai; Desktop par <b>WhatsApp Bill</b> PDF download + bill summary open karta hai.
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 shrink-0 ml-3"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
