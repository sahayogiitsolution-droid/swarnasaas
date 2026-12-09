export type TenantPlan = 'Basic Catalog' | 'Pro POS + ERP' | 'Enterprise';
export type TenantStatus = 'active' | 'paused';

export interface Tenant {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  city: string;
  state: string;
  gstin: string;
  hallmarkLicense: string;
  planTier: TenantPlan;
  validTill: string;
  status: TenantStatus;
  logo: string;
  bannerHeadline: string;
  bannerSubtitle: string;
  bannerOffer: string;
  bannerImage?: string;
  primaryColor: string;
}

export interface BullionRates {
  gold24k: number; // per 10g or per 1g? Let's use per 1g for granular calculation, or display per 10g. Let's store per 1g (e.g. 7450).
  gold22k: number;
  gold18k: number;
  gold9kt: number;
  silver999: number;
  updatedAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  sku: string;
  barcode: string;
  huid: string;
  hsn: string;
  category: string; // Rings, Necklace, Mangalsutra, Bangles, Earrings, Chains, Pendants, Bridal Sets, Men's Collection, Silverware
  purity: '24K' | '22K' | '18K' | '9KT' | 'Silver 999';
  grossWeight: number; // grams
  stoneWeight: number; // grams
  netWeight: number; // grams
  wastagePercent: number;
  makingChargeType: 'percent' | 'per_gram' | 'none';
  makingChargeValue: number;
  pricingMode?: 'weight_based' | 'fixed_price';
  fixedPrice?: number;
  stoneCharges: number;
  stockQty: number;
  reorderAlert: number;
  location: string; // Counter-1, Bridal-Lounge, Safe-Vault-A
  imageUrl: string;
}

export interface OldGoldExchange {
  purity: string;
  grossWeight: number;
  dustDeductionPercent: number;
  netWeight: number;
  ratePerGram: number;
  value: number;
}

export interface InvoiceItem {
  productId: string;
  sku: string;
  name: string;
  purity: string;
  netWeight: number;
  rate: number;
  makingCharge: number;
  stoneCharges: number;
  pricingMode?: 'weight_based' | 'fixed_price';
  total: number;
}

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNo: string;
  type: 'estimate' | 'gst_invoice';
  date: string;
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  customerPan?: string;
  items: InvoiceItem[];
  oldGoldExchange?: OldGoldExchange;
  kittyRedemptionAmount?: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  discount: number;
  roundOff: number;
  grandTotal: number;
  amountPaid?: number;
  balanceDue?: number;
  paymentMode: 'cash' | 'upi' | 'card' | 'neft' | 'khata';
  status: 'paid' | 'unpaid' | 'queued_offline';
  panAlertRequired: boolean;
}

export interface Karigar {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  address: string;
  fineGoldBalance: number; // grams (positive means karigar owes gold, negative means jeweler owes)
  cashMazdooriBalance: number; // INR
}

export interface KarigarTransaction {
  id: string;
  tenantId: string;
  karigarId: string;
  date: string;
  type: 'issue_gold' | 'receive_ornament';
  grossWt: number;
  tunchPercent: number;
  pureGoldWt: number;
  wastageAllowed: number;
  mazdooriAmount: number;
  notes: string;
}

export interface KittyMember {
  id: string;
  tenantId: string;
  memberName: string;
  phone: string;
  monthlyAmount: number;
  mode: 'gold_grams' | 'fixed_cash';
  totalMonthsPaid: number;
  goldAccumulatedGrams: number;
  cashAccumulated: number;
  status: 'active' | 'matured' | 'redeemed';
  joinDate: string;
}

export interface KhataEntry {
  id: string;
  tenantId: string;
  customerName: string;
  phone: string;
  amountDue: number;
  amountPaid: number;
  type: 'pos_due' | 'udhaar' | 'advance' | 'recovery';
  date: string;
  notes: string;
}

export interface GirviLoan {
  id: string;
  tenantId: string;
  loanNo: string;
  customerName: string;
  phone: string;
  addressId: string;
  ornamentDesc: string;
  grossWeight: number;
  netWeight: number;
  goldValuation: number;
  principalLoan: number;
  monthlyInterestRate: number; // e.g. 1.5%
  packetNo: string;
  startDate: string;
  status: 'active' | 'released';
  interestPaidTotal: number;
  releasedDate?: string;
}

export interface OnlineLead {
  id: string;
  tenantId: string;
  customerName: string;
  phone: string;
  type: 'order' | 'visit_booking';
  productSku?: string;
  productTitle?: string;
  preferredDate?: string;
  notes: string;
  status: 'new' | 'contacted' | 'converted';
  date: string;
}

export interface ERPConfig {
  tenantId: string;
  targetErp: 'standalone' | 'tally' | 'marg' | 'busy' | 'zoho';
  voucherPrefix: string;
  webhookUrl: string;
  ledgerSales: string;
  ledgerCgst: string;
  ledgerSgst: string;
  ledgerOldGold: string;
  ledgerKarigar: string;
  ledgerKitty: string;
  ledgerGirvi: string;
}

export interface OfflineQueueItem {
  id: string;
  type: 'create_invoice' | 'update_inventory' | 'add_lead';
  payload: any;
  timestamp: string;
}
