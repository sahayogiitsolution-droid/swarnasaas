import { jsPDF } from 'jspdf';
import { Invoice, Tenant } from '../types';

const formatRs = (num: number) => `Rs. ${Math.round(num).toLocaleString('en-IN')}`;

export const generateInvoicePdf = (
  invoice: Invoice,
  tenant: Tenant,
  size: 'a4' | 'thermal' = 'a4'
): { doc: jsPDF; filename: string; blob: Blob; file: File } => {
  const safeInvNo = invoice.invoiceNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeInvNo}_${size.toUpperCase()}.pdf`;

  let doc: jsPDF;

  if (size === 'thermal') {
    // 80mm thermal roll width, dynamic height based on items
    const estimatedHeight = 145 + invoice.items.length * 18 + (invoice.oldGoldExchange ? 10 : 0);
    doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, Math.max(160, estimatedHeight)]
    });

    let y = 10;
    const center = 40;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(tenant.name, center, y, { align: 'center' });
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`${tenant.city}, ${tenant.state}`, center, y, { align: 'center' });
    y += 4;
    doc.text(`Ph: ${tenant.phone}`, center, y, { align: 'center' });
    y += 4;
    doc.text(`GSTIN: ${tenant.gstin}`, center, y, { align: 'center' });
    y += 4;
    doc.text(`BIS Lic: ${tenant.hallmarkLicense}`, center, y, { align: 'center' });
    y += 5;

    doc.setLineWidth(0.3);
    doc.line(5, y, 75, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(invoice.type === 'gst_invoice' ? 'TAX INVOICE' : 'ESTIMATE / QUOTATION', center, y, { align: 'center' });
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Bill No: ${invoice.invoiceNo}`, 5, y);
    doc.text(`Date: ${invoice.date}`, 75, y, { align: 'right' });
    y += 4;
    doc.text(`Cust: ${invoice.customerName}`, 5, y);
    y += 4;
    doc.text(`Ph: ${invoice.customerPhone}`, 5, y);
    y += 4;

    doc.line(5, y, 75, y);
    y += 4;

    doc.setFont('helvetica', 'bold');
    doc.text('Item', 5, y);
    doc.text('Net Wt', 48, y, { align: 'right' });
    doc.text('Amount', 75, y, { align: 'right' });
    y += 3;
    doc.line(5, y, 75, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    invoice.items.forEach((item) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(item.name.slice(0, 26), 5, y);
      doc.text(
        item.pricingMode === 'fixed_price' && item.netWeight <= 0 ? '1 Pc' : `${item.netWeight}g`,
        48,
        y,
        { align: 'right' }
      );
      doc.text(formatRs(item.total), 75, y, { align: 'right' });
      y += 3.8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      const subline =
        item.pricingMode === 'fixed_price'
          ? `Fixed Price / MRP (Zero Making)${item.netWeight > 0 ? ` | Wt: ${item.netWeight}g` : ''}`
          : `Metal: ${item.netWeight}g @ ${formatRs(item.rate)}/g | ${
              item.makingCharge === 0 ? 'Zero Making' : `MC: ${formatRs(item.makingCharge)}`
            }`;
      doc.text(subline, 5, y);
      y += 4.5;
    });

    doc.line(5, y, 75, y);
    y += 4;

    doc.setFontSize(7.5);
    doc.text('Subtotal:', 5, y);
    doc.text(formatRs(invoice.subtotal), 75, y, { align: 'right' });
    y += 4;

    if (invoice.discount > 0) {
      doc.text('Discount:', 5, y);
      doc.text(`- ${formatRs(invoice.discount)}`, 75, y, { align: 'right' });
      y += 4;
    }

    if (invoice.oldGoldExchange) {
      doc.text('Old Gold Exchange:', 5, y);
      doc.text(`- ${formatRs(invoice.oldGoldExchange.value)}`, 75, y, { align: 'right' });
      y += 4;
    }

    if (invoice.kittyRedemptionAmount && invoice.kittyRedemptionAmount > 0) {
      doc.text('Kitty Redemption:', 5, y);
      doc.text(`- ${formatRs(invoice.kittyRedemptionAmount)}`, 75, y, { align: 'right' });
      y += 4;
    }

    if (invoice.type === 'gst_invoice') {
      doc.text('CGST (1.5%):', 5, y);
      doc.text(formatRs(invoice.cgst), 75, y, { align: 'right' });
      y += 3.8;
      doc.text('SGST (1.5%):', 5, y);
      doc.text(formatRs(invoice.sgst), 75, y, { align: 'right' });
      y += 4;
    }

    doc.line(5, y, 75, y);
    y += 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('GRAND TOTAL:', 5, y);
    doc.text(formatRs(invoice.grandTotal), 75, y, { align: 'right' });
    y += 5;

    const paid = invoice.amountPaid ?? invoice.grandTotal;
    const due = invoice.balanceDue ?? 0;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Paid (${invoice.paymentMode.toUpperCase()}):`, 5, y);
    doc.text(formatRs(paid), 75, y, { align: 'right' });
    y += 4;

    if (due > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('Baki / Balance Due:', 5, y);
      doc.text(formatRs(due), 75, y, { align: 'right' });
      y += 5;
    }

    y += 3;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Thank you for shopping with us!', center, y, { align: 'center' });
  } else {
    // A4 Formal Invoice (210mm x 297mm)
    doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    let y = 18;
    const left = 15;
    const right = 195;
    const center = 105;

    // Top Border Box
    doc.setDrawColor(180, 83, 9);
    doc.setLineWidth(0.6);
    doc.rect(10, 10, 190, 277);

    // Shop Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(120, 53, 15);
    doc.text(tenant.name.toUpperCase(), center, y, { align: 'center' });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${tenant.city}, ${tenant.state}  |  Phone: ${tenant.phone}`, center, y, { align: 'center' });
    y += 5;
    doc.text(`GSTIN: ${tenant.gstin}  |  BIS Hallmark License: ${tenant.hallmarkLicense}`, center, y, { align: 'center' });
    y += 6;

    // Document Title Banner
    doc.setFillColor(254, 243, 199);
    doc.rect(11, y, 188, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(146, 64, 14);
    doc.text(
      invoice.type === 'gst_invoice' ? 'GST TAX INVOICE (ORIGINAL FOR RECIPIENT)' : 'ESTIMATE / QUOTATION SLIP',
      center,
      y + 5.5,
      { align: 'center' }
    );
    y += 14;

    // Customer & Bill Meta
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Billed To:', left, y);
    doc.text('Invoice Details:', 130, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.text(`Customer: ${invoice.customerName}`, left, y);
    doc.text(`Invoice No: ${invoice.invoiceNo}`, 130, y);
    y += 5;

    doc.text(`Phone: ${invoice.customerPhone}`, left, y);
    doc.text(`Date: ${invoice.date}`, 130, y);
    y += 5;

    if (invoice.customerGstin) {
      doc.text(`Customer GSTIN: ${invoice.customerGstin}`, left, y);
    }
    doc.text(`Payment Mode: ${invoice.paymentMode.toUpperCase()}`, 130, y);
    y += 5;

    if (invoice.customerPan) {
      doc.text(`Customer PAN: ${invoice.customerPan}`, left, y);
      y += 5;
    }

    y += 3;
    // Table Header
    doc.setFillColor(248, 250, 252);
    doc.rect(left, y, right - left, 8, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(left, y, right, y);
    doc.line(left, y + 8, right, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('#', left + 2, y + 5.5);
    doc.text('Item Description / SKU', left + 10, y + 5.5);
    doc.text('Purity', 102, y + 5.5);
    doc.text('Net Wt', 125, y + 5.5, { align: 'right' });
    doc.text('Rate/g', 148, y + 5.5, { align: 'right' });
    doc.text('Making', 170, y + 5.5, { align: 'right' });
    doc.text('Total', right - 2, y + 5.5, { align: 'right' });
    y += 13;

    // Items
    doc.setFont('helvetica', 'normal');
    invoice.items.forEach((item, idx) => {
      const isFixed = item.pricingMode === 'fixed_price';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(String(idx + 1), left + 2, y);
      doc.text(item.name, left + 10, y);
      doc.setFont('helvetica', 'normal');
      doc.text(item.purity, 102, y);
      doc.text(isFixed && item.netWeight <= 0 ? '1 Pc' : `${item.netWeight}g`, 125, y, { align: 'right' });
      doc.text(isFixed ? 'Fixed MRP' : formatRs(item.rate), 148, y, { align: 'right' });
      doc.text(isFixed || item.makingCharge === 0 ? 'Rs. 0' : formatRs(item.makingCharge), 170, y, {
        align: 'right'
      });
      doc.setFont('helvetica', 'bold');
      doc.text(formatRs(item.total), right - 2, y, { align: 'right' });
      y += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const itemDetailsLine = isFixed
        ? `SKU: ${item.sku} | Fixed Price / MRP (Zero Making)${
            item.stoneCharges > 0 ? ` | Stone Charges: ${formatRs(item.stoneCharges)}` : ''
          }`
        : `SKU: ${item.sku} | Metal Value: ${formatRs(item.netWeight * item.rate)}${
            item.makingCharge === 0 ? ' | Zero Making' : ''
          } | Stone Charges: ${formatRs(item.stoneCharges)}`;
      doc.text(itemDetailsLine, left + 10, y);
      doc.setTextColor(15, 23, 42);
      y += 4;
      doc.line(left, y, right, y);
      y += 5;
    });

    // Totals Summary
    y += 2;
    const summaryLeft = 115;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');

    doc.text('Subtotal:', summaryLeft, y);
    doc.text(formatRs(invoice.subtotal), right - 2, y, { align: 'right' });
    y += 5.5;

    if (invoice.discount > 0) {
      doc.setTextColor(4, 120, 87);
      doc.text('Discount:', summaryLeft, y);
      doc.text(`- ${formatRs(invoice.discount)}`, right - 2, y, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      y += 5.5;
    }

    if (invoice.oldGoldExchange) {
      doc.setTextColor(190, 18, 60);
      doc.text(`Old Gold Exchange (${invoice.oldGoldExchange.netWeight}g):`, summaryLeft, y);
      doc.text(`- ${formatRs(invoice.oldGoldExchange.value)}`, right - 2, y, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      y += 5.5;
    }

    if (invoice.kittyRedemptionAmount && invoice.kittyRedemptionAmount > 0) {
      doc.setTextColor(126, 34, 206);
      doc.text('Gold Kitty Redemption:', summaryLeft, y);
      doc.text(`- ${formatRs(invoice.kittyRedemptionAmount)}`, right - 2, y, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      y += 5.5;
    }

    if (invoice.type === 'gst_invoice') {
      doc.text('CGST (1.5%):', summaryLeft, y);
      doc.text(formatRs(invoice.cgst), right - 2, y, { align: 'right' });
      y += 5.5;
      doc.text('SGST (1.5%):', summaryLeft, y);
      doc.text(formatRs(invoice.sgst), right - 2, y, { align: 'right' });
      y += 5.5;
    }

    doc.setDrawColor(180, 83, 9);
    doc.line(summaryLeft, y, right, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('GRAND TOTAL:', summaryLeft, y);
    doc.setTextColor(180, 83, 9);
    doc.text(formatRs(invoice.grandTotal), right - 2, y, { align: 'right' });
    y += 7;

    const paid = invoice.amountPaid ?? invoice.grandTotal;
    const due = invoice.balanceDue ?? 0;

    doc.setFontSize(9.5);
    doc.setTextColor(4, 120, 87);
    doc.text('Amount Paid / Received:', summaryLeft, y);
    doc.text(formatRs(paid), right - 2, y, { align: 'right' });
    y += 5.5;

    if (due > 0) {
      doc.setTextColor(190, 18, 60);
      doc.text('Baki / Balance Due (Udhaar):', summaryLeft, y);
      doc.text(formatRs(due), right - 2, y, { align: 'right' });
      y += 6;
    }

    // Footer Signatory
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Terms: Goods once sold will be exchanged as per BIS purity norms.', left, 265);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`For ${tenant.name}`, right - 2, 255, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text('Authorized Signatory', right - 2, 270, { align: 'right' });
  }

  const blob = doc.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });
  return { doc, filename, blob, file };
};

export const buildWhatsAppInvoiceMessage = (
  invoice: Invoice,
  tenant: Tenant,
  pdfUrl?: string
): string => {
  const paid = invoice.amountPaid ?? invoice.grandTotal;
  const due = invoice.balanceDue ?? 0;

  const itemsText = invoice.items
    .map((it, idx) => {
      if (it.pricingMode === 'fixed_price') {
        const wtTag = it.netWeight > 0 ? ` (${it.netWeight}g)` : '';
        return `${idx + 1}. *${it.name}*${wtTag}\n   Fixed MRP (Zero Making) = *₹${it.total.toLocaleString('en-IN')}*`;
      }
      const mcTag =
        it.makingCharge > 0
          ? ` + Making: ₹${it.makingCharge.toLocaleString('en-IN')}`
          : ' (Zero Making)';
      return `${idx + 1}. *${it.name}* (${it.netWeight}g)\n   Metal: ₹${Math.round(it.netWeight * it.rate).toLocaleString('en-IN')} (@ ₹${it.rate}/g)${mcTag} = *₹${it.total.toLocaleString('en-IN')}*`;
    })
    .join('\n');

  return [
    `💎 *${tenant.name}*`,
    `📍 ${tenant.city}, ${tenant.state}`,
    `🧾 *${invoice.type === 'gst_invoice' ? 'GST Tax Invoice' : 'Estimate Bill'}:* ${invoice.invoiceNo}`,
    `📅 *Date:* ${invoice.date}`,
    `👤 *Customer:* ${invoice.customerName}`,
    ``,
    `*Items Purchased:*`,
    itemsText,
    ``,
    invoice.discount > 0 ? `🏷️ *Discount:* -₹${invoice.discount.toLocaleString('en-IN')}` : '',
    invoice.oldGoldExchange ? `♻️ *Old Gold Exchange:* -₹${invoice.oldGoldExchange.value.toLocaleString('en-IN')}` : '',
    invoice.type === 'gst_invoice' ? `🏛️ *GST (3%):* ₹${Math.round(invoice.cgst + invoice.sgst).toLocaleString('en-IN')}` : '',
    `💰 *Grand Total:* *₹${invoice.grandTotal.toLocaleString('en-IN')}*`,
    `✅ *Paid (${invoice.paymentMode.toUpperCase()}):* ₹${paid.toLocaleString('en-IN')}`,
    due > 0 ? `⚠️ *Baki / Balance Due:* *₹${due.toLocaleString('en-IN')}*` : '',
    pdfUrl ? `` : '',
    pdfUrl ? `📄 *Open / Download PDF Bill:*\n${pdfUrl}` : '',
    ``,
    `Thank you for choosing ${tenant.name}! 🙏`
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
};

export const buildWhatsAppPdfMessage = (
  invoice: Invoice,
  tenant: Tenant,
  pdfUrl: string
): string => {
  const paid = invoice.amountPaid ?? invoice.grandTotal;
  const due = invoice.balanceDue ?? 0;

  return [
    `💎 *${tenant.name}*`,
    `📄 *${invoice.type === 'gst_invoice' ? 'PDF Tax Invoice' : 'PDF Estimate Bill'}:* ${invoice.invoiceNo}`,
    `📅 *Date:* ${invoice.date}`,
    `👤 *Customer:* ${invoice.customerName}`,
    `💰 *Grand Total:* *₹${invoice.grandTotal.toLocaleString('en-IN')}*`,
    `✅ *Paid:* ₹${paid.toLocaleString('en-IN')}`,
    due > 0 ? `⚠️ *Baki / Due:* *₹${due.toLocaleString('en-IN')}*` : '',
    ``,
    `👇 *Tap link to Open / Download PDF Bill:*`,
    pdfUrl,
    ``,
    `Thank you for shopping with ${tenant.name}! 🙏`
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
};

export interface PublicBillPayload {
  invoice: Invoice;
  tenant: Pick<Tenant, 'id' | 'name' | 'city' | 'state' | 'phone' | 'whatsapp' | 'gstin' | 'hallmarkLicense'>;
}

const toUrlSafeBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromUrlSafeBase64 = (str: string): Uint8Array => {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

export const encodePublicBillPayload = (invoice: Invoice, tenant: Tenant): string => {
  const payload: PublicBillPayload = {
    invoice,
    tenant: {
      id: tenant.id,
      name: tenant.name,
      city: tenant.city,
      state: tenant.state,
      phone: tenant.phone,
      whatsapp: tenant.whatsapp,
      gstin: tenant.gstin,
      hallmarkLicense: tenant.hallmarkLicense,
    },
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return toUrlSafeBase64(bytes);
};

export const decodePublicBillPayload = (encoded: string): PublicBillPayload | null => {
  try {
    if (!encoded || encoded.length > 16000) return null;
    const bytes = fromUrlSafeBase64(encoded.trim());
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed?.invoice?.invoiceNo || !parsed?.tenant?.name || !Array.isArray(parsed?.invoice?.items)) {
      return null;
    }
    return parsed as PublicBillPayload;
  } catch {
    return null;
  }
};
