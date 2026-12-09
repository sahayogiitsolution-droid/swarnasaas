import { Tenant, BullionRates, Product, Karigar, KittyMember, KhataEntry, GirviLoan, OnlineLead, ERPConfig } from './types';

export const DEFAULT_TENANT_CATEGORIES: string[] = [
  'Rings',
  'Necklace',
  'Mangalsutra',
  'Bangles',
  'Earrings',
  'Chains',
  'Pendants',
  'Bridal Sets',
  "Men's Collection",
  'Silverware',
];

export const createDefaultBullionRates = (): BullionRates => ({
  gold24k: 7450,
  gold22k: 6850,
  gold18k: 5650,
  gold9kt: 3100,
  silver999: 92.5,
  updatedAt: new Date().toISOString(),
});

export const createDefaultErpConfig = (tenantId: string, prefix = 'JW/26-27/'): ERPConfig => ({
  tenantId,
  targetErp: 'tally',
  voucherPrefix: prefix,
  webhookUrl: 'https://api.swarnacloud.in/webhook/tally-sync',
  ledgerSales: 'Sales - Gold Ornaments (916)',
  ledgerCgst: 'Output CGST @ 1.5%',
  ledgerSgst: 'Output SGST @ 1.5%',
  ledgerOldGold: 'Old Gold URD Purchase Clearing',
  ledgerKarigar: 'Karigar Metal Control A/c',
  ledgerKitty: 'Gold Kitty Saving Liability',
  ledgerGirvi: 'Girvi Loan Principal Advance',
});

export const getTenantSkuPrefix = (name: string, tenantId: string): string => {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words.slice(0, 3).map((w) => w[0].toUpperCase()).join('');
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return tenantId.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase() || 'SWJ';
};

export interface DemoProductTemplate {
  code: string;
  skuSuffix: string;
  barcodeSuffix: string;
  huid: string;
  hsn: string;
  category: string;
  purity: Product['purity'];
  grossWeight: number;
  stoneWeight: number;
  netWeight: number;
  wastagePercent: number;
  makingChargeType: Product['makingChargeType'];
  makingChargeValue: number;
  stoneCharges: number;
  stockQty: number;
  reorderAlert: number;
  location: string;
  imageUrl: string;
}

export const SWARNA_MAHAL_DEMO_TEMPLATES: DemoProductTemplate[] = [
  {
    code: '101',
    skuSuffix: 'NG-001',
    barcodeSuffix: '1001',
    huid: 'HUID99281',
    hsn: '7113',
    category: 'Necklace',
    purity: '22K',
    grossWeight: 45.5,
    stoneWeight: 2.5,
    netWeight: 43.0,
    wastagePercent: 12.0,
    makingChargeType: 'per_gram',
    makingChargeValue: 650,
    stoneCharges: 4500,
    stockQty: 2,
    reorderAlert: 1,
    location: 'Bridal-Lounge',
    imageUrl: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '102',
    skuSuffix: 'RG-042',
    barcodeSuffix: '1002',
    huid: 'HUID55432',
    hsn: '7113',
    category: 'Rings',
    purity: '22K',
    grossWeight: 8.2,
    stoneWeight: 0.7,
    netWeight: 7.5,
    wastagePercent: 10.0,
    makingChargeType: 'percent',
    makingChargeValue: 14.0,
    stoneCharges: 1200,
    stockQty: 5,
    reorderAlert: 2,
    location: 'Counter-1',
    imageUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '103',
    skuSuffix: 'MS-012',
    barcodeSuffix: '1003',
    huid: 'HUID77890',
    hsn: '7113',
    category: 'Mangalsutra',
    purity: '22K',
    grossWeight: 22.0,
    stoneWeight: 1.0,
    netWeight: 21.0,
    wastagePercent: 11.0,
    makingChargeType: 'per_gram',
    makingChargeValue: 550,
    stoneCharges: 2000,
    stockQty: 3,
    reorderAlert: 1,
    location: 'Counter-1',
    imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '104',
    skuSuffix: 'BG-088',
    barcodeSuffix: '1004',
    huid: 'HUID33491',
    hsn: '7113',
    category: 'Bangles',
    purity: '22K',
    grossWeight: 52.0,
    stoneWeight: 0.0,
    netWeight: 52.0,
    wastagePercent: 12.5,
    makingChargeType: 'per_gram',
    makingChargeValue: 600,
    stoneCharges: 0,
    stockQty: 4,
    reorderAlert: 2,
    location: 'Safe-Vault-A',
    imageUrl: 'https://images.unsplash.com/photo-1611591475270-4b3602526569?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '105',
    skuSuffix: 'BR-009',
    barcodeSuffix: '1005',
    huid: 'HUID88123',
    hsn: '7113',
    category: 'Bridal Sets',
    purity: '22K',
    grossWeight: 68.0,
    stoneWeight: 14.5,
    netWeight: 53.5,
    wastagePercent: 15.0,
    makingChargeType: 'percent',
    makingChargeValue: 18.0,
    stoneCharges: 25000,
    stockQty: 2,
    reorderAlert: 1,
    location: 'Bridal-Lounge',
    imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '106',
    skuSuffix: 'ER-102',
    barcodeSuffix: '1006',
    huid: 'HUID44109',
    hsn: '7113',
    category: 'Earrings',
    purity: '18K',
    grossWeight: 14.2,
    stoneWeight: 3.2,
    netWeight: 11.0,
    wastagePercent: 12.0,
    makingChargeType: 'per_gram',
    makingChargeValue: 800,
    stoneCharges: 8500,
    stockQty: 6,
    reorderAlert: 2,
    location: 'Counter-1',
    imageUrl: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&auto=format&fit=crop&q=80',
  },
  {
    code: '107',
    skuSuffix: 'CH-011',
    barcodeSuffix: '1007',
    huid: 'HUID11029',
    hsn: '7113',
    category: 'Chains',
    purity: '22K',
    grossWeight: 24.0,
    stoneWeight: 0.0,
    netWeight: 24.0,
    wastagePercent: 9.0,
    makingChargeType: 'per_gram',
    makingChargeValue: 450,
    stoneCharges: 0,
    stockQty: 5,
    reorderAlert: 2,
    location: 'Counter-1',
    imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80',
  },
];

export const buildSwarnaDemoProductsForTenant = (tenant: Pick<Tenant, 'id' | 'name'>): Product[] => {
  const prefix = getTenantSkuPrefix(tenant.name, tenant.id);
  const numericSeed = tenant.id.replace(/[^0-9]/g, '').slice(-4) || '100';
  return SWARNA_MAHAL_DEMO_TEMPLATES.map((tpl) => ({
    id: `swarna-${tenant.id}-${tpl.code}`,
    tenantId: tenant.id,
    sku: `${prefix}-${tpl.skuSuffix}`,
    barcode: `890${numericSeed}${tpl.barcodeSuffix}`,
    huid: tpl.huid,
    hsn: tpl.hsn,
    category: tpl.category,
    purity: tpl.purity,
    grossWeight: tpl.grossWeight,
    stoneWeight: tpl.stoneWeight,
    netWeight: tpl.netWeight,
    wastagePercent: tpl.wastagePercent,
    makingChargeType: tpl.makingChargeType,
    makingChargeValue: tpl.makingChargeValue,
    stoneCharges: tpl.stoneCharges,
    stockQty: tpl.stockQty,
    reorderAlert: tpl.reorderAlert,
    location: tpl.location,
    imageUrl: tpl.imageUrl,
  }));
};

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tenant-1',
    name: 'Swarna Mahal Jewellers',
    ownerName: 'Rajendra Prasad Verma',
    phone: '+91 98390 12345',
    whatsapp: '919839012345',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    gstin: '09AABCS1429B1Z8',
    hallmarkLicense: 'HM/C-987654',
    planTier: 'Pro POS + ERP',
    validTill: '2027-12-31',
    status: 'active',
    logo: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80',
    bannerHeadline: 'Royal Awadhi Heritage Collection',
    bannerSubtitle: 'Exquisite BIS 916 Hallmarked Gold & Certified Diamond Masterpieces',
    bannerOffer: 'Flat 25% Off on Making Charges this Wedding Season',
    primaryColor: '#B45309'
  },
  {
    id: 'tenant-2',
    name: 'Ratna Heritage Diamonds',
    ownerName: 'Vikramaditya Kothari',
    phone: '+91 94140 98765',
    whatsapp: '919414098765',
    city: 'Jaipur',
    state: 'Rajasthan',
    gstin: '08AAACR5521C1ZU',
    hallmarkLicense: 'HM/C-445566',
    planTier: 'Enterprise',
    validTill: '2028-06-30',
    status: 'active',
    logo: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80',
    bannerHeadline: 'Jaipur Kundan Meena & Polki Studio',
    bannerSubtitle: 'Handcrafted Royal Gemstone Jewellery Direct from Artisans',
    bannerOffer: 'Complimentary Solitaire Upgrade on Bridal Bookings Above ₹2 Lakhs',
    primaryColor: '#7F1D1D'
  },
  {
    id: 'tenant-3',
    name: 'Kalyanika Gold & Silver',
    ownerName: 'Sitaram Jaiswal',
    phone: '+91 94501 55443',
    whatsapp: '919450155443',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    gstin: '09AAACK8892E1ZX',
    hallmarkLicense: 'HM/C-112233',
    planTier: 'Pro POS + ERP',
    validTill: '2027-12-31',
    status: 'active',
    logo: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80',
    bannerHeadline: 'Traditional Banarasi Gold & Silver Ornaments',
    bannerSubtitle: 'Pure 916 BIS Hallmark Gold for Every Auspicious Celebration',
    bannerOffer: 'Special Rates on Silver Coins & Utensils for Dhanteras',
    primaryColor: '#D97706'
  }
];

export const INITIAL_BULLION_RATES: Record<string, BullionRates> = {
  'tenant-1': {
    gold24k: 7450,
    gold22k: 6850,
    gold18k: 5650,
    gold9kt: 3100,
    silver999: 92.5,
    updatedAt: new Date().toISOString()
  },
  'tenant-2': {
    gold24k: 7500,
    gold22k: 6900,
    gold18k: 5700,
    gold9kt: 3150,
    silver999: 94.0,
    updatedAt: new Date().toISOString()
  },
  'tenant-3': {
    gold24k: 7400,
    gold22k: 6800,
    gold18k: 5600,
    gold9kt: 3050,
    silver999: 91.0,
    updatedAt: new Date().toISOString()
  }
};

export const INITIAL_PRODUCTS: Product[] = INITIAL_TENANTS.flatMap((tenant) =>
  buildSwarnaDemoProductsForTenant(tenant)
);

export const INITIAL_KARIGARS: Karigar[] = [
  {
    id: 'kar-1',
    tenantId: 'tenant-1',
    name: 'Ustad Habib Karigar',
    phone: '+91 98391 88899',
    address: 'Chowk Sarafa Bazaar, Lucknow',
    fineGoldBalance: 125.5,
    cashMazdooriBalance: 14500
  },
  {
    id: 'kar-2',
    tenantId: 'tenant-1',
    name: 'Ramesh Sonar & Sons',
    phone: '+91 94150 44332',
    address: 'Aminabad Gold Market, Lucknow',
    fineGoldBalance: 45.0,
    cashMazdooriBalance: 0
  },
  {
    id: 'kar-3',
    tenantId: 'tenant-2',
    name: 'Gopal Meenakari Works',
    phone: '+91 94141 77889',
    address: 'Johari Bazaar, Jaipur',
    fineGoldBalance: 82.0,
    cashMazdooriBalance: 9800
  },
  {
    id: 'kar-4',
    tenantId: 'tenant-3',
    name: 'Vishwanath Kashi Arts',
    phone: '+91 94502 66778',
    address: 'Thatheri Bazaar, Varanasi',
    fineGoldBalance: 64.5,
    cashMazdooriBalance: 7200
  }
];

export const INITIAL_KITTY_MEMBERS: KittyMember[] = [
  {
    id: 'kit-1',
    tenantId: 'tenant-1',
    memberName: 'Sunita Agarwal',
    phone: '+91 98392 11122',
    monthlyAmount: 10000,
    mode: 'gold_grams',
    totalMonthsPaid: 8,
    goldAccumulatedGrams: 11.68,
    cashAccumulated: 80000,
    status: 'active',
    joinDate: '2026-04-10'
  },
  {
    id: 'kit-2',
    tenantId: 'tenant-1',
    memberName: 'Anil Kumar Rastogi',
    phone: '+91 94503 77888',
    monthlyAmount: 25000,
    mode: 'fixed_cash',
    totalMonthsPaid: 12,
    goldAccumulatedGrams: 0,
    cashAccumulated: 300000,
    status: 'matured',
    joinDate: '2025-12-01'
  },
  {
    id: 'kit-3',
    tenantId: 'tenant-2',
    memberName: 'Meenakshi Rathore',
    phone: '+91 94142 33221',
    monthlyAmount: 15000,
    mode: 'gold_grams',
    totalMonthsPaid: 6,
    goldAccumulatedGrams: 13.04,
    cashAccumulated: 90000,
    status: 'active',
    joinDate: '2026-06-05'
  },
  {
    id: 'kit-4',
    tenantId: 'tenant-3',
    memberName: 'Kavita Chaurasia',
    phone: '+91 94504 55667',
    monthlyAmount: 5000,
    mode: 'gold_grams',
    totalMonthsPaid: 5,
    goldAccumulatedGrams: 3.67,
    cashAccumulated: 25000,
    status: 'active',
    joinDate: '2026-07-01'
  }
];

export const INITIAL_KHATA: KhataEntry[] = [
  {
    id: 'kha-1',
    tenantId: 'tenant-1',
    customerName: 'Dr. Manoj Mishra',
    phone: '+91 98395 44332',
    amountDue: 45000,
    amountPaid: 100000,
    type: 'pos_due',
    date: '2026-11-20',
    notes: 'Remaining balance for wedding ring set'
  },
  {
    id: 'kha-2',
    tenantId: 'tenant-1',
    customerName: 'Pankaj Singhal (Advocate)',
    phone: '+91 94151 22119',
    amountDue: 18500,
    amountPaid: 0,
    type: 'udhaar',
    date: '2026-12-02',
    notes: 'Silver coin advance purchase'
  },
  {
    id: 'kha-3',
    tenantId: 'tenant-2',
    customerName: 'Raghavendra Singh',
    phone: '+91 94143 88990',
    amountDue: 32000,
    amountPaid: 150000,
    type: 'pos_due',
    date: '2026-11-28',
    notes: 'Polki necklace balance payment'
  },
  {
    id: 'kha-4',
    tenantId: 'tenant-3',
    customerName: 'Suresh Tiwari',
    phone: '+91 94505 11223',
    amountDue: 12000,
    amountPaid: 40000,
    type: 'udhaar',
    date: '2026-12-01',
    notes: 'Gold chain balance'
  }
];

export const INITIAL_GIRVI: GirviLoan[] = [
  {
    id: 'gir-1',
    tenantId: 'tenant-1',
    loanNo: 'GIR-2026-089',
    customerName: 'Ram Kumar Yadav',
    phone: '+91 98396 77665',
    addressId: 'Aadhar: XXXX-XXXX-4412',
    ornamentDesc: 'Gold Bangle Pair (Old)',
    grossWeight: 35.0,
    netWeight: 33.5,
    goldValuation: 220000,
    principalLoan: 150000,
    monthlyInterestRate: 1.5,
    packetNo: 'PKT-104',
    startDate: '2026-08-15',
    status: 'active',
    interestPaidTotal: 6750
  },
  {
    id: 'gir-2',
    tenantId: 'tenant-2',
    loanNo: 'GIR-2026-041',
    customerName: 'Mahendra Saini',
    phone: '+91 94145 66778',
    addressId: 'Aadhar: XXXX-XXXX-8821',
    ornamentDesc: '22K Gold Chain & Ring',
    grossWeight: 24.0,
    netWeight: 23.0,
    goldValuation: 155000,
    principalLoan: 100000,
    monthlyInterestRate: 1.5,
    packetNo: 'PKT-209',
    startDate: '2026-09-10',
    status: 'active',
    interestPaidTotal: 4500
  },
  {
    id: 'gir-3',
    tenantId: 'tenant-3',
    loanNo: 'GIR-2026-019',
    customerName: 'Brijesh Gupta',
    phone: '+91 94506 33445',
    addressId: 'Aadhar: XXXX-XXXX-1934',
    ornamentDesc: 'Gold Mangalsutra',
    grossWeight: 20.0,
    netWeight: 19.2,
    goldValuation: 128000,
    principalLoan: 80000,
    monthlyInterestRate: 1.5,
    packetNo: 'PKT-302',
    startDate: '2026-10-05',
    status: 'active',
    interestPaidTotal: 2400
  }
];

export const INITIAL_LEADS: OnlineLead[] = [
  {
    id: 'lead-1',
    tenantId: 'tenant-1',
    customerName: 'Priya Sharma',
    phone: '+91 98398 12345',
    type: 'order',
    productSku: 'SMJ-NG-001',
    productTitle: 'Royal Awadhi Heritage Necklace',
    notes: 'Wants to customize with ruby gemstones in center. Visiting Saturday.',
    status: 'new',
    date: '2026-12-07'
  },
  {
    id: 'lead-2',
    tenantId: 'tenant-1',
    customerName: 'Deepak Tandon',
    phone: '+91 94152 99887',
    type: 'visit_booking',
    preferredDate: '2026-12-10',
    notes: 'Looking for engagement ring set budget 1.5 Lakhs',
    status: 'contacted',
    date: '2026-12-06'
  },
  {
    id: 'lead-3',
    tenantId: 'tenant-2',
    customerName: 'Ananya Shekhawat',
    phone: '+91 94149 22110',
    type: 'order',
    productSku: 'RHD-NG-001',
    productTitle: '22K Heritage Necklace',
    notes: 'Requested bridal consultation appointment',
    status: 'new',
    date: '2026-12-08'
  },
  {
    id: 'lead-4',
    tenantId: 'tenant-3',
    customerName: 'Ritu Verma',
    phone: '+91 94509 77661',
    type: 'visit_booking',
    preferredDate: '2026-12-12',
    notes: 'Interested in 22K Mangalsutra & Bangles set',
    status: 'new',
    date: '2026-12-08'
  }
];

export const INITIAL_ERP_CONFIG: ERPConfig = createDefaultErpConfig('tenant-1', 'SMJ/26-27/');
