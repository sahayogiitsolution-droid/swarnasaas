import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  Tenant, BullionRates, Product, Invoice, Karigar, KarigarTransaction, 
  KittyMember, KhataEntry, GirviLoan, OnlineLead, ERPConfig, OfflineQueueItem 
} from '../types';
import { 
  INITIAL_TENANTS, INITIAL_BULLION_RATES, INITIAL_PRODUCTS, 
  INITIAL_KARIGARS, INITIAL_KITTY_MEMBERS, INITIAL_KHATA, 
  INITIAL_GIRVI, INITIAL_LEADS, INITIAL_ERP_CONFIG,
  DEFAULT_TENANT_CATEGORIES, createDefaultBullionRates, createDefaultErpConfig,
  getTenantSkuPrefix, buildSwarnaDemoProductsForTenant
} from '../initialData';
import { Language } from '../i18n';
import { computeSyncDelta, SyncSnapshot } from '../utils/d1SyncDiff';
import { logoutServerSession } from '../utils/authClient';
import { registerTamperListener, sanitizeSafeUrl } from '../utils/securityGuard';

interface CustomerBagItem {
  product: Product;
  quantity: number;
}

interface StoreContextType {
  mode: 'super_admin' | 'customer_front' | 'shop_erp';
  setMode: (mode: 'super_admin' | 'customer_front' | 'shop_erp') => void;
  authenticatedShopId: string | null;
  isSuperAdminAuthenticated: boolean;
  superAdminToken: string | null;
  authToken: string | null;
  showAdminLoginModal: boolean;
  loginInitialTab: 'staff' | 'super_admin';
  openAdminLogin: (tab?: 'staff' | 'super_admin') => void;
  closeAdminLogin: () => void;
  authenticateShopStaff: (tenantId: string, token?: string) => void;
  authenticateSuperAdmin: (token?: string) => void;
  logoutAuth: () => void;
  activeTenantId: string;
  setActiveTenantId: (id: string) => void;
  lockedTenantId: string | null;
  urlShopParam: string | null;
  isResolvingShopLink: boolean;
  publicBaseUrl: string;
  setPublicBaseUrl: (url: string) => void;
  getTenantShareUrl: (tenantId: string) => string;
  activeTenant: Tenant;
  tenants: Tenant[];
  setTenants: React.Dispatch<React.SetStateAction<Tenant[]>>;
  updateTenant: (tenant: Tenant) => void;
  toggleTenantStatus: (tenantId: string) => void;
  deleteTenant: (tenantId: string) => void;
  
  lang: Language;
  setLang: (lang: Language) => void;
  
  isOnline: boolean;
  setIsOnline: (status: boolean) => void;
  offlineQueue: OfflineQueueItem[];
  
  bullionRates: Record<string, BullionRates>;
  updateBullionRates: (tenantId: string, gold24kVal: number, silverVal?: number) => void;
  
  tenantCategories: Record<string, string[]>;
  addCategory: (tenantId: string, categoryName: string) => void;
  deleteCategory: (tenantId: string, categoryName: string) => void;
  
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  
  invoices: Invoice[];
  createInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNo' | 'date'>) => Invoice;
  updateInvoice: (invoice: Invoice) => void;
  deleteInvoice: (invoiceId: string) => void;
  
  karigars: Karigar[];
  addKarigar: (karigar: Omit<Karigar, 'id' | 'fineGoldBalance' | 'cashMazdooriBalance'>) => void;
  recordKarigarTx: (tx: Omit<KarigarTransaction, 'id' | 'date'>) => void;
  karigarTransactions: KarigarTransaction[];
  
  kittyMembers: KittyMember[];
  addKittyMember: (member: Omit<KittyMember, 'id' | 'totalMonthsPaid' | 'goldAccumulatedGrams' | 'cashAccumulated' | 'status' | 'joinDate'>) => void;
  payKittyInstallment: (memberId: string) => void;
  
  khataEntries: KhataEntry[];
  addKhataEntry: (entry: Omit<KhataEntry, 'id' | 'date'>) => void;
  
  girviLoans: GirviLoan[];
  addGirviLoan: (loan: Omit<GirviLoan, 'id' | 'loanNo' | 'status' | 'interestPaidTotal' | 'startDate'>) => void;
  releaseGirviLoan: (loanId: string) => void;
  
  onlineLeads: OnlineLead[];
  addOnlineLead: (lead: Omit<OnlineLead, 'id' | 'date' | 'status'>) => void;
  updateLeadStatus: (leadId: string, status: OnlineLead['status']) => void;
  
  erpConfig: Record<string, ERPConfig>;
  updateErpConfig: (config: ERPConfig) => void;
  
  customerBag: CustomerBagItem[];
  addToCustomerBag: (product: Product) => void;
  removeFromCustomerBag: (productId: string) => void;
  clearCustomerBag: () => void;
  
  provisionTenantDemoData: (tenant: Tenant) => void;
  syncSwarnaDemoCatalogToAllTenants: () => number;
  resetDemoData: () => void;
}

const slugifyShopName = (name: string): string =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const extractShopParamFromUrl = (): string | null => {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryShop = params.get('shop') || params.get('tenant');
  if (queryShop && queryShop.trim()) return queryShop.trim();

  const pathMatch = window.location.pathname.match(/^\/shop\/([^/]+)\/?$/i);
  if (pathMatch && pathMatch[1]) return decodeURIComponent(pathMatch[1]).trim();
  return null;
};

const findTenantByParam = (list: Tenant[], param: string): Tenant | undefined => {
  const normalized = param.trim().toLowerCase();
  return list.find(
    (t) =>
      t.id.toLowerCase() === normalized ||
      slugifyShopName(t.name) === normalized
  );
};

const DEFAULT_CLOUDFLARE_URL = 'https://swarnasaas.swarnasaas.workers.dev';

const resolveDefaultPublicBaseUrl = (): string => {
  if (typeof window === 'undefined') return DEFAULT_CLOUDFLARE_URL;
  const saved = localStorage.getItem('swarna_public_base_url');
  if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
  const host = window.location.hostname.toLowerCase();
  if (host.endsWith('.run.app') || host === 'localhost' || host === '127.0.0.1') {
    return DEFAULT_CLOUDFLARE_URL;
  }
  return window.location.origin.replace(/\/+$/, '');
};

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [urlShopParam] = useState<string | null>(() => extractShopParamFromUrl());
  const [d1HydrationDone, setD1HydrationDone] = useState<boolean>(false);
  const [publicBaseUrl, setPublicBaseUrlState] = useState<string>(() => resolveDefaultPublicBaseUrl());

  const [mode, setModeState] = useState<'super_admin' | 'customer_front' | 'shop_erp'>('customer_front');
  const [authenticatedShopId, setAuthenticatedShopId] = useState<string | null>(null);
  const [isSuperAdminAuthenticated, setIsSuperAdminAuthenticated] = useState<boolean>(false);
  const [superAdminToken, setSuperAdminToken] = useState<string | null>(null);
  const [shopToken, setShopToken] = useState<string | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);
  const [loginInitialTab, setLoginInitialTab] = useState<'staff' | 'super_admin'>('staff');

  const activeAuthToken = superAdminToken || shopToken;

  const [activeTenantId, setActiveTenantIdState] = useState<string>(() => {
    return localStorage.getItem('swarna_active_tenant') || 'tenant-1';
  });

  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('swarna_lang') as Language) || 'en';
  });

  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>(() => {
    const saved = localStorage.getItem('swarna_offline_queue');
    return saved ? JSON.parse(saved) : [];
  });

  const [tenants, setTenants] = useState<Tenant[]>(() => {
    const saved = localStorage.getItem('swarna_tenants');
    return saved ? JSON.parse(saved) : INITIAL_TENANTS;
  });

  const [bullionRates, setBullionRates] = useState<Record<string, BullionRates>>(() => {
    const saved = localStorage.getItem('swarna_bullion_rates');
    return saved ? JSON.parse(saved) : INITIAL_BULLION_RATES;
  });

  const [tenantCategories, setTenantCategories] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem('swarna_tenant_categories');
    return saved ? JSON.parse(saved) : {
      'tenant-1': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'],
      'tenant-2': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'],
      'tenant-3': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware']
    };
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('swarna_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('swarna_invoices');
    return saved ? JSON.parse(saved) : [
      {
        id: 'inv-001',
        tenantId: 'tenant-1',
        invoiceNo: 'SMJ/26-27/001',
        type: 'gst_invoice',
        date: '2026-12-05',
        customerName: 'Rajeshwari Devi',
        customerPhone: '+91 98390 55443',
        customerGstin: '09AABCR9911K1Z2',
        customerPan: 'ABCDE1234F',
        items: [
          {
            productId: 'prod-102',
            sku: 'SMJ-RG-042',
            name: 'Diamond Studded Gold Ring',
            purity: '22K',
            netWeight: 7.5,
            rate: 6850,
            makingCharge: 1200,
            stoneCharges: 1200,
            total: 54275
          }
        ],
        subtotal: 52694.17,
        cgst: 790.41,
        sgst: 790.41,
        discount: 0,
        roundOff: 0.01,
        grandTotal: 54275,
        paymentMode: 'upi',
        status: 'paid',
        panAlertRequired: false
      }
    ];
  });

  const [karigars, setKarigars] = useState<Karigar[]>(() => {
    const saved = localStorage.getItem('swarna_karigars');
    return saved ? JSON.parse(saved) : INITIAL_KARIGARS;
  });

  const [karigarTransactions, setKarigarTransactions] = useState<KarigarTransaction[]>(() => {
    const saved = localStorage.getItem('swarna_karigar_tx');
    return saved ? JSON.parse(saved) : [
      {
        id: 'ktx-1',
        tenantId: 'tenant-1',
        karigarId: 'kar-1',
        date: '2026-12-01',
        type: 'issue_gold',
        grossWt: 130.0,
        tunchPercent: 99.5,
        pureGoldWt: 129.35,
        wastageAllowed: 0,
        mazdooriAmount: 0,
        notes: 'Raw 999 gold bar issued for bangle making'
      }
    ];
  });

  const [kittyMembers, setKittyMembers] = useState<KittyMember[]>(() => {
    const saved = localStorage.getItem('swarna_kitty');
    return saved ? JSON.parse(saved) : INITIAL_KITTY_MEMBERS;
  });

  const [khataEntries, setKhataEntries] = useState<KhataEntry[]>(() => {
    const saved = localStorage.getItem('swarna_khata');
    return saved ? JSON.parse(saved) : INITIAL_KHATA;
  });

  const [girviLoans, setGirviLoans] = useState<GirviLoan[]>(() => {
    const saved = localStorage.getItem('swarna_girvi');
    return saved ? JSON.parse(saved) : INITIAL_GIRVI;
  });

  const [onlineLeads, setOnlineLeads] = useState<OnlineLead[]>(() => {
    const saved = localStorage.getItem('swarna_leads');
    return saved ? JSON.parse(saved) : INITIAL_LEADS;
  });

  const [erpConfig, setErpConfig] = useState<Record<string, ERPConfig>>(() => {
    const saved = localStorage.getItem('swarna_erp_config');
    return saved ? JSON.parse(saved) : { 'tenant-1': INITIAL_ERP_CONFIG };
  });

  const [customerBag, setCustomerBag] = useState<CustomerBagItem[]>([]);

  const d1AvailableRef = useRef<boolean>(false);
  const d1ReadyRef = useRef<boolean>(false);
  const lastSyncedSnapshotRef = useRef<SyncSnapshot | null>(null);

  // Hydrate from Cloudflare D1 when deployed on Cloudflare Workers + D1 (/api/sync)
  const syncFromD1 = async (tokenOverride?: string | null, markHydrationDone = false) => {
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      const effectiveToken = tokenOverride !== undefined ? tokenOverride : activeAuthToken;
      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }
      const res = await fetch('/api/sync', { headers });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) return;
      const json = await res.json();
      if (!json?.configured) return;

      d1AvailableRef.current = true;
      if (json.hasData && json.data) {
        const d = json.data;
        const isSuperScope = json.scope === 'super_admin';
        const isShopScope = json.scope === 'shop';
        const hydratedSnapshot: SyncSnapshot = {
          tenants: Array.isArray(d.tenants) && d.tenants.length > 0 ? d.tenants : tenants,
          bullionRates: d.bullionRates || bullionRates,
          tenantCategories: d.tenantCategories || tenantCategories,
          products: Array.isArray(d.products) ? d.products : products,
          invoices: Array.isArray(d.invoices) ? d.invoices : [],
          karigars: Array.isArray(d.karigars) ? d.karigars : [],
          karigarTransactions: Array.isArray(d.karigarTransactions) ? d.karigarTransactions : [],
          kittyMembers: Array.isArray(d.kittyMembers) ? d.kittyMembers : [],
          khataEntries: Array.isArray(d.khataEntries) ? d.khataEntries : [],
          girviLoans: Array.isArray(d.girviLoans) ? d.girviLoans : [],
          onlineLeads: Array.isArray(d.onlineLeads) ? d.onlineLeads : [],
          erpConfig: d.erpConfig || {},
        };
        const mergedProducts = (() => {
          const result = [...hydratedSnapshot.products];
          for (const t of hydratedSnapshot.tenants) {
            const existingForTenant = result.filter((p) => p.tenantId === t.id);
            const demoItems = buildSwarnaDemoProductsForTenant(t);
            for (const demo of demoItems) {
              if (!existingForTenant.some((p) => p.id === demo.id || p.huid === demo.huid)) {
                result.push(demo);
              }
            }
          }
          return result;
        })();

        const mergedRates = { ...hydratedSnapshot.bullionRates };
        const mergedCategories = { ...hydratedSnapshot.tenantCategories };
        const mergedErpConfig = { ...hydratedSnapshot.erpConfig };
        for (const t of hydratedSnapshot.tenants) {
          if (!mergedRates[t.id]) mergedRates[t.id] = createDefaultBullionRates();
          if (!mergedCategories[t.id]) mergedCategories[t.id] = [...DEFAULT_TENANT_CATEGORIES];
          if ((isSuperScope || isShopScope) && !mergedErpConfig[t.id]) {
            mergedErpConfig[t.id] = createDefaultErpConfig(t.id, `${getTenantSkuPrefix(t.name, t.id)}/26-27/`);
          }
        }

        const mergedSnapshot: SyncSnapshot = {
          ...hydratedSnapshot,
          bullionRates: mergedRates,
          tenantCategories: mergedCategories,
          products: mergedProducts,
          erpConfig: mergedErpConfig,
        };

        lastSyncedSnapshotRef.current = isSuperScope ? hydratedSnapshot : mergedSnapshot;

        setTenants(hydratedSnapshot.tenants);
        setBullionRates(mergedRates);
        setTenantCategories(mergedCategories);
        setProducts(mergedProducts);
        setInvoices(hydratedSnapshot.invoices);
        setKarigars(hydratedSnapshot.karigars);
        setKarigarTransactions(hydratedSnapshot.karigarTransactions);
        setKittyMembers(hydratedSnapshot.kittyMembers);
        setKhataEntries(hydratedSnapshot.khataEntries);
        setGirviLoans(hydratedSnapshot.girviLoans);
        setOnlineLeads(hydratedSnapshot.onlineLeads);
        setErpConfig(mergedErpConfig);
      } else {
        // Empty D1 database: seed initial state once
        const initialSnapshot: SyncSnapshot = {
          tenants,
          bullionRates,
          tenantCategories,
          products,
          invoices,
          karigars,
          karigarTransactions,
          kittyMembers,
          khataEntries,
          girviLoans,
          onlineLeads,
          erpConfig,
        };
        const seedRes = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'seed', data: initialSnapshot })
        });
        if (seedRes.ok) {
          lastSyncedSnapshotRef.current = initialSnapshot;
        }
      }
      d1ReadyRef.current = true;
    } catch {
      // Local preview without Cloudflare Worker binding uses localStorage seamlessly
    } finally {
      if (markHydrationDone) setD1HydrationDone(true);
    }
  };

  useEffect(() => {
    void syncFromD1(null, true);
  }, []);

  // Ensure localStorage-only preview also receives missing Swarna Mahal demo products once
  useEffect(() => {
    if (localStorage.getItem('swarna_all_tenants_demo_v2') === 'done') return;
    setProducts((prev) => {
      const next = [...prev];
      let added = false;
      for (const t of tenants) {
        const existingForTenant = next.filter((p) => p.tenantId === t.id);
        for (const demo of buildSwarnaDemoProductsForTenant(t)) {
          if (!existingForTenant.some((p) => p.id === demo.id || p.huid === demo.huid)) {
            next.push(demo);
            added = true;
          }
        }
      }
      return added ? next : prev;
    });
    setBullionRates((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const t of tenants) {
        if (!next[t.id]) {
          next[t.id] = createDefaultBullionRates();
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setTenantCategories((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const t of tenants) {
        if (!next[t.id]) {
          next[t.id] = [...DEFAULT_TENANT_CATEGORIES];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    localStorage.setItem('swarna_all_tenants_demo_v2', 'done');
  }, [tenants]);

  const matchedUrlTenant = urlShopParam ? findTenantByParam(tenants, urlShopParam) : undefined;
  const lockedTenantId = matchedUrlTenant ? matchedUrlTenant.id : null;
  const isResolvingShopLink = Boolean(urlShopParam && !matchedUrlTenant && !d1HydrationDone);

  useEffect(() => {
    if (lockedTenantId && activeTenantId !== lockedTenantId && !isSuperAdminAuthenticated) {
      setActiveTenantIdState(lockedTenantId);
    }
  }, [lockedTenantId, activeTenantId, isSuperAdminAuthenticated]);

  const setActiveTenantId = (id: string) => {
    if (lockedTenantId && !isSuperAdminAuthenticated && id !== lockedTenantId) {
      return;
    }
    setActiveTenantIdState(id);
  };

  const setPublicBaseUrl = (url: string) => {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (/^(javascript|data|vbscript):/i.test(cleaned)) {
      return;
    }
    const finalUrl = cleaned || DEFAULT_CLOUDFLARE_URL;
    setPublicBaseUrlState(finalUrl);
    localStorage.setItem('swarna_public_base_url', finalUrl);
  };

  const getTenantShareUrl = (tenantId: string) => {
    const safeUrl = sanitizeSafeUrl(publicBaseUrl);
    const cleanBase = (safeUrl && /^https?:\/\//i.test(safeUrl) ? safeUrl : DEFAULT_CLOUDFLARE_URL).replace(/\/+$/, '');
    return `${cleanBase}/?shop=${encodeURIComponent(tenantId)}`;
  };

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('swarna_active_tenant', activeTenantId);
    localStorage.setItem('swarna_lang', lang);
    localStorage.setItem('swarna_tenants', JSON.stringify(tenants));
    localStorage.setItem('swarna_bullion_rates', JSON.stringify(bullionRates));
    localStorage.setItem('swarna_tenant_categories', JSON.stringify(tenantCategories));
    localStorage.setItem('swarna_products', JSON.stringify(products));
    localStorage.setItem('swarna_invoices', JSON.stringify(invoices));
    localStorage.setItem('swarna_karigars', JSON.stringify(karigars));
    localStorage.setItem('swarna_karigar_tx', JSON.stringify(karigarTransactions));
    localStorage.setItem('swarna_kitty', JSON.stringify(kittyMembers));
    localStorage.setItem('swarna_khata', JSON.stringify(khataEntries));
    localStorage.setItem('swarna_girvi', JSON.stringify(girviLoans));
    localStorage.setItem('swarna_leads', JSON.stringify(onlineLeads));
    localStorage.setItem('swarna_erp_config', JSON.stringify(erpConfig));
    localStorage.setItem('swarna_offline_queue', JSON.stringify(offlineQueue));
  }, [mode, activeTenantId, lang, tenants, bullionRates, tenantCategories, products, invoices, karigars, karigarTransactions, kittyMembers, khataEntries, girviLoans, onlineLeads, erpConfig, offlineQueue]);

  // Debounced delta sync to Cloudflare D1 (writes ONLY changed/added/deleted records)
  useEffect(() => {
    if (!d1AvailableRef.current || !d1ReadyRef.current || !isOnline) return;

    const nextSnapshot: SyncSnapshot = {
      tenants,
      bullionRates,
      tenantCategories,
      products,
      invoices,
      karigars,
      karigarTransactions,
      kittyMembers,
      khataEntries,
      girviLoans,
      onlineLeads,
      erpConfig,
    };

    const prevSnapshot = lastSyncedSnapshotRef.current;
    if (!prevSnapshot) return;

    const { payload, hasChanges } = computeSyncDelta(prevSnapshot, nextSnapshot);
    if (!hasChanges) return;

    const timer = window.setTimeout(async () => {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (activeAuthToken) {
          headers.Authorization = `Bearer ${activeAuthToken}`;
        }
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          lastSyncedSnapshotRef.current = nextSnapshot;
        }
      } catch {
        // Retry automatically on next mutation when connection resumes
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [isOnline, activeAuthToken, tenants, bullionRates, tenantCategories, products, invoices, karigars, karigarTransactions, kittyMembers, khataEntries, girviLoans, onlineLeads, erpConfig]);

  const activeTenant = tenants.find(t => t.id === activeTenantId) || tenants[0];

  const updateBullionRates = (tId: string, gold24kVal: number, silverVal?: number) => {
    const g24 = Number(gold24kVal);
    // Proportionally update 22K (91.6%), 18K (75.0%), and 9KT (37.5%) from 24K
    const g22 = Math.round(g24 * 0.916);
    const g18 = Math.round(g24 * 0.750);
    const g9 = Math.round(g24 * 0.375);
    const currentSil = bullionRates[tId]?.silver999 || 92.5;

    const newRates: BullionRates = {
      gold24k: g24,
      gold22k: g22,
      gold18k: g18,
      gold9kt: g9,
      silver999: silverVal !== undefined ? Number(silverVal) : currentSil,
      updatedAt: new Date().toISOString()
    };
    setBullionRates(prev => ({ ...prev, [tId]: newRates }));
  };

  const addCategory = (tenantId: string, catName: string) => {
    setTenantCategories(prev => {
      const list = prev[tenantId] || [];
      if (list.includes(catName)) return prev;
      return { ...prev, [tenantId]: [...list, catName] };
    });
  };

  const deleteCategory = (tenantId: string, catName: string) => {
    setTenantCategories(prev => {
      const list = prev[tenantId] || [];
      return { ...prev, [tenantId]: list.filter(c => c !== catName) };
    });
  };

  const addProduct = (productData: Omit<Product, 'id'>) => {
    const newProd: Product = {
      ...productData,
      id: 'prod-' + Date.now()
    };
    setProducts(prev => [newProd, ...prev]);
  };

  const updateProduct = (updated: Product) => {
    setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const createInvoice = (invoiceData: Omit<Invoice, 'id' | 'invoiceNo' | 'date'>) => {
    const count = invoices.filter(inv => inv.tenantId === invoiceData.tenantId).length + 1;
    const invNo = `${activeTenant.name.substring(0, 3).toUpperCase()}/26-27/${String(count).padStart(3, '0')}`;
    const newInvoice: Invoice = {
      ...invoiceData,
      id: 'inv-' + Date.now(),
      invoiceNo: invNo,
      date: new Date().toISOString().split('T')[0],
      status: isOnline ? (invoiceData.status || 'paid') : 'queued_offline'
    };

    if (!isOnline) {
      setOfflineQueue(prev => [...prev, {
        id: 'q-' + Date.now(),
        type: 'create_invoice',
        payload: newInvoice,
        timestamp: new Date().toISOString()
      }]);
    }

    // Deduct stock quantities from products
    setProducts(prev => prev.map(p => {
      const soldItem = invoiceData.items.find(item => item.productId === p.id);
      if (soldItem) {
        return { ...p, stockQty: Math.max(0, p.stockQty - 1) };
      }
      return p;
    }));

    // Auto-sync pending balance / baki to Customer Khata
    if (newInvoice.balanceDue && newInvoice.balanceDue > 0) {
      const khataEntry: KhataEntry = {
        id: 'kha-' + Date.now(),
        tenantId: invoiceData.tenantId,
        customerName: invoiceData.customerName,
        phone: invoiceData.customerPhone,
        amountDue: newInvoice.balanceDue,
        amountPaid: newInvoice.amountPaid || 0,
        type: 'pos_due',
        date: new Date().toISOString().split('T')[0],
        notes: `Baki / Udhaar from Invoice ${invNo}`
      };
      setKhataEntries(prev => [khataEntry, ...prev]);
    }

    setInvoices(prev => [newInvoice, ...prev]);
    return newInvoice;
  };

  const updateInvoice = (updated: Invoice) => {
    const existing = invoices.find((inv) => inv.id === updated.id);
    if (!existing) return;

    // Reconcile product stock delta (restore old items, deduct updated items)
    setProducts((prev) =>
      prev.map((p) => {
        if (p.tenantId !== updated.tenantId) return p;
        const oldCount = existing.items.filter((i) => i.productId === p.id).length;
        const newCount = updated.items.filter((i) => i.productId === p.id).length;
        const delta = oldCount - newCount;
        if (delta === 0) return p;
        return { ...p, stockQty: Math.max(0, p.stockQty + delta) };
      })
    );

    // Reconcile auto-linked POS Khata Baki entry
    const expectedNote = `Baki / Udhaar from Invoice ${existing.invoiceNo}`;
    const newDue = Math.max(0, updated.balanceDue || 0);
    setKhataEntries((prev) => {
      const idx = prev.findIndex(
        (k) => k.tenantId === updated.tenantId && k.type === 'pos_due' && k.notes === expectedNote
      );
      if (newDue > 0) {
        if (idx >= 0) {
          return prev.map((k, i) =>
            i === idx
              ? {
                  ...k,
                  customerName: updated.customerName,
                  phone: updated.customerPhone,
                  amountDue: newDue,
                  amountPaid: updated.amountPaid || 0,
                  date: updated.date,
                }
              : k
          );
        }
        return [
          {
            id: 'kha-' + Date.now(),
            tenantId: updated.tenantId,
            customerName: updated.customerName,
            phone: updated.customerPhone,
            amountDue: newDue,
            amountPaid: updated.amountPaid || 0,
            type: 'pos_due',
            date: updated.date,
            notes: expectedNote,
          },
          ...prev,
        ];
      }
      if (idx >= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      return prev;
    });

    setInvoices((prev) => prev.map((inv) => (inv.id === updated.id ? updated : inv)));
  };

  const deleteInvoice = (invoiceId: string) => {
    const target = invoices.find((inv) => inv.id === invoiceId);
    if (!target) return;

    // Restore product stock quantities from deleted invoice
    setProducts((prev) =>
      prev.map((p) => {
        if (p.tenantId !== target.tenantId) return p;
        const count = target.items.filter((i) => i.productId === p.id).length;
        if (count === 0) return p;
        return { ...p, stockQty: p.stockQty + count };
      })
    );

    // Remove auto-linked POS Khata Baki entry for deleted invoice
    const expectedNote = `Baki / Udhaar from Invoice ${target.invoiceNo}`;
    setKhataEntries((prev) =>
      prev.filter(
        (k) => !(k.tenantId === target.tenantId && k.type === 'pos_due' && k.notes === expectedNote)
      )
    );

    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
  };

  const addKarigar = (kData: Omit<Karigar, 'id' | 'fineGoldBalance' | 'cashMazdooriBalance'>) => {
    const newK: Karigar = {
      ...kData,
      id: 'kar-' + Date.now(),
      fineGoldBalance: 0,
      cashMazdooriBalance: 0
    };
    setKarigars(prev => [...prev, newK]);
  };

  const recordKarigarTx = (txData: Omit<KarigarTransaction, 'id' | 'date'>) => {
    const newTx: KarigarTransaction = {
      ...txData,
      id: 'ktx-' + Date.now(),
      date: new Date().toISOString().split('T')[0]
    };
    setKarigarTransactions(prev => [newTx, ...prev]);

    // Update karigar balances
    setKarigars(prev => prev.map(k => {
      if (k.id === txData.karigarId) {
        let newGold = k.fineGoldBalance;
        let newCash = k.cashMazdooriBalance;
        if (txData.type === 'issue_gold') {
          newGold += txData.pureGoldWt;
        } else {
          newGold -= txData.pureGoldWt;
          newCash += txData.mazdooriAmount;
        }
        return { ...k, fineGoldBalance: newGold, cashMazdooriBalance: newCash };
      }
      return k;
    }));
  };

  const addKittyMember = (mD: Omit<KittyMember, 'id' | 'totalMonthsPaid' | 'goldAccumulatedGrams' | 'cashAccumulated' | 'status' | 'joinDate'>) => {
    const newM: KittyMember = {
      ...mD,
      id: 'kit-' + Date.now(),
      totalMonthsPaid: 0,
      goldAccumulatedGrams: 0,
      cashAccumulated: 0,
      status: 'active',
      joinDate: new Date().toISOString().split('T')[0]
    };
    setKittyMembers(prev => [...prev, newM]);
  };

  const payKittyInstallment = (memberId: string) => {
    const currentRates = bullionRates[activeTenantId] || { gold22k: 6850 };
    setKittyMembers(prev => prev.map(m => {
      if (m.id === memberId) {
        const nextPaid = m.totalMonthsPaid + 1;
        const addedGold = m.mode === 'gold_grams' ? Number((m.monthlyAmount / currentRates.gold22k).toFixed(2)) : 0;
        const addedCash = m.monthlyAmount;
        return {
          ...m,
          totalMonthsPaid: nextPaid,
          goldAccumulatedGrams: Number((m.goldAccumulatedGrams + addedGold).toFixed(2)),
          cashAccumulated: m.cashAccumulated + addedCash,
          status: nextPaid >= 12 ? 'matured' : 'active'
        };
      }
      return m;
    }));
  };

  const addKhataEntry = (entry: Omit<KhataEntry, 'id' | 'date'>) => {
    const newE: KhataEntry = {
      ...entry,
      id: 'kha-' + Date.now(),
      date: new Date().toISOString().split('T')[0]
    };
    setKhataEntries(prev => [newE, ...prev]);
  };

  const addGirviLoan = (loan: Omit<GirviLoan, 'id' | 'loanNo' | 'status' | 'interestPaidTotal' | 'startDate'>) => {
    const count = girviLoans.length + 1;
    const newG: GirviLoan = {
      ...loan,
      id: 'gir-' + Date.now(),
      loanNo: `GIR-2026-${String(count).padStart(3, '0')}`,
      status: 'active',
      interestPaidTotal: 0,
      startDate: new Date().toISOString().split('T')[0]
    };
    setGirviLoans(prev => [newG, ...prev]);
  };

  const releaseGirviLoan = (loanId: string) => {
    setGirviLoans(prev => prev.map(g => g.id === loanId ? { ...g, status: 'released', releasedDate: new Date().toISOString().split('T')[0] } : g));
  };

  const addOnlineLead = (lead: Omit<OnlineLead, 'id' | 'date' | 'status'>) => {
    const newL: OnlineLead = {
      ...lead,
      id: 'lead-' + Date.now(),
      date: new Date().toISOString().split('T')[0],
      status: 'new'
    };
    setOnlineLeads(prev => [newL, ...prev]);
  };

  const updateLeadStatus = (leadId: string, status: OnlineLead['status']) => {
    setOnlineLeads(prev => prev.map(l => l.id === leadId ? { ...l, status } : l));
  };

  const updateErpConfig = (config: ERPConfig) => {
    setErpConfig(prev => ({ ...prev, [config.tenantId]: config }));
  };

  const addToCustomerBag = (product: Product) => {
    setCustomerBag(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCustomerBag = (productId: string) => {
    setCustomerBag(prev => prev.filter(item => item.product.id !== productId));
  };

  const clearCustomerBag = () => {
    setCustomerBag([]);
  };

  const provisionTenantDemoData = (tenant: Tenant) => {
    const demoProducts = buildSwarnaDemoProductsForTenant(tenant);
    setProducts((prev) => {
      const existing = prev.filter((p) => p.tenantId === tenant.id);
      const additions = demoProducts.filter(
        (demo) => !existing.some((p) => p.id === demo.id || p.huid === demo.huid)
      );
      return additions.length > 0 ? [...additions, ...prev] : prev;
    });
    setBullionRates((prev) =>
      prev[tenant.id] ? prev : { ...prev, [tenant.id]: createDefaultBullionRates() }
    );
    setTenantCategories((prev) =>
      prev[tenant.id] ? prev : { ...prev, [tenant.id]: [...DEFAULT_TENANT_CATEGORIES] }
    );
    setErpConfig((prev) =>
      prev[tenant.id]
        ? prev
        : {
            ...prev,
            [tenant.id]: createDefaultErpConfig(
              tenant.id,
              `${getTenantSkuPrefix(tenant.name, tenant.id)}/26-27/`
            ),
          }
    );
  };

  const syncSwarnaDemoCatalogToAllTenants = (): number => {
    let addedCount = 0;
    const nextProducts = [...products];
    const nextRates = { ...bullionRates };
    const nextCats = { ...tenantCategories };
    const nextErp = { ...erpConfig };

    for (const t of tenants) {
      const existing = nextProducts.filter((p) => p.tenantId === t.id);
      for (const demo of buildSwarnaDemoProductsForTenant(t)) {
        if (!existing.some((p) => p.id === demo.id || p.huid === demo.huid)) {
          nextProducts.push(demo);
          addedCount += 1;
        }
      }
      if (!nextRates[t.id]) nextRates[t.id] = createDefaultBullionRates();
      if (!nextCats[t.id]) nextCats[t.id] = [...DEFAULT_TENANT_CATEGORIES];
      if (!nextErp[t.id]) {
        nextErp[t.id] = createDefaultErpConfig(
          t.id,
          `${getTenantSkuPrefix(t.name, t.id)}/26-27/`
        );
      }
    }

    if (addedCount > 0) setProducts(nextProducts);
    setBullionRates(nextRates);
    setTenantCategories(nextCats);
    setErpConfig(nextErp);
    return addedCount;
  };

  const resetDemoData = async () => {
    localStorage.clear();
    const defaultCats = {
      'tenant-1': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'],
      'tenant-2': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware'],
      'tenant-3': ['Rings', 'Necklace', 'Mangalsutra', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets', "Men's Collection", 'Silverware']
    };
    if (d1AvailableRef.current) {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (activeAuthToken) {
          headers.Authorization = `Bearer ${activeAuthToken}`;
        }
        await fetch('/api/sync', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            mode: 'replace',
            data: {
              tenants: INITIAL_TENANTS,
              bullionRates: INITIAL_BULLION_RATES,
              tenantCategories: defaultCats,
              products: INITIAL_PRODUCTS,
              invoices: [],
              karigars: INITIAL_KARIGARS,
              karigarTransactions: [],
              kittyMembers: INITIAL_KITTY_MEMBERS,
              khataEntries: INITIAL_KHATA,
              girviLoans: INITIAL_GIRVI,
              onlineLeads: INITIAL_LEADS,
              erpConfig: { 'tenant-1': INITIAL_ERP_CONFIG },
            },
          }),
        });
      } catch {
        // Ignore network error on reset
      }
    }
    setTenants(INITIAL_TENANTS);
    setBullionRates(INITIAL_BULLION_RATES);
    setProducts(INITIAL_PRODUCTS);
    setKarigars(INITIAL_KARIGARS);
    setKarigarTransactions([]);
    setKittyMembers(INITIAL_KITTY_MEMBERS);
    setKhataEntries(INITIAL_KHATA);
    setGirviLoans(INITIAL_GIRVI);
    setOnlineLeads(INITIAL_LEADS);
    setErpConfig({ 'tenant-1': INITIAL_ERP_CONFIG });
    setCustomerBag([]);
    setOfflineQueue([]);
    window.location.reload();
  };

  const openAdminLogin = (tab: 'staff' | 'super_admin' = 'staff') => {
    setLoginInitialTab(tab);
    setShowAdminLoginModal(true);
  };

  const closeAdminLogin = () => {
    setShowAdminLoginModal(false);
  };

  const authenticateShopStaff = (tenantId: string, token?: string) => {
    setActiveTenantId(tenantId);
    setAuthenticatedShopId(tenantId);
    setShopToken(token || null);
    setShowAdminLoginModal(false);
    setModeState('shop_erp');
    if (token) {
      void syncFromD1(token);
    }
  };

  const authenticateSuperAdmin = (token?: string) => {
    setIsSuperAdminAuthenticated(true);
    setSuperAdminToken(token || null);
    setShowAdminLoginModal(false);
    setModeState('super_admin');
    if (token) {
      void syncFromD1(token);
    }
  };

  const logoutAuth = () => {
    void logoutServerSession(superAdminToken);
    void logoutServerSession(shopToken);
    setAuthenticatedShopId(null);
    setIsSuperAdminAuthenticated(false);
    setSuperAdminToken(null);
    setShopToken(null);
    setModeState('customer_front');

    if (d1AvailableRef.current) {
      [
        'swarna_invoices',
        'swarna_karigars',
        'swarna_karigar_tx',
        'swarna_kitty',
        'swarna_khata',
        'swarna_girvi',
        'swarna_leads',
        'swarna_erp_config',
      ].forEach((k) => localStorage.removeItem(k));

      lastSyncedSnapshotRef.current = {
        tenants,
        bullionRates,
        tenantCategories,
        products,
        invoices: [],
        karigars: [],
        karigarTransactions: [],
        kittyMembers: [],
        khataEntries: [],
        girviLoans: [],
        onlineLeads: [],
        erpConfig: {},
      };
      setInvoices([]);
      setKarigars([]);
      setKarigarTransactions([]);
      setKittyMembers([]);
      setKhataEntries([]);
      setGirviLoans([]);
      setOnlineLeads([]);
      setErpConfig({});
      void syncFromD1(null);
    }
  };

  const logoutRef = useRef(logoutAuth);
  logoutRef.current = logoutAuth;

  useEffect(() => {
    return registerTamperListener(() => {
      logoutRef.current();
    });
  }, []);

  const updateTenant = (updated: Tenant) => {
    setTenants((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const toggleTenantStatus = (tenantId: string) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenantId ? { ...t, status: t.status === 'active' ? 'paused' : 'active' } : t
      )
    );
  };

  const deleteTenant = (tenantId: string) => {
    setTenants((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((t) => t.id !== tenantId);
      if (activeTenantId === tenantId && filtered[0]) {
        setActiveTenantId(filtered[0].id);
      }
      return filtered;
    });
  };

  const setMode = (target: 'super_admin' | 'customer_front' | 'shop_erp') => {
    if (target === 'customer_front') {
      setModeState('customer_front');
      return;
    }
    if (target === 'shop_erp') {
      if (isSuperAdminAuthenticated || authenticatedShopId === activeTenantId) {
        setModeState('shop_erp');
      } else {
        openAdminLogin('staff');
      }
      return;
    }
    if (target === 'super_admin') {
      if (isSuperAdminAuthenticated) {
        setModeState('super_admin');
      } else {
        openAdminLogin('super_admin');
      }
    }
  };

  return (
    <StoreContext.Provider value={{
      mode, setMode,
      authenticatedShopId, isSuperAdminAuthenticated, superAdminToken, authToken: activeAuthToken,
      showAdminLoginModal, loginInitialTab,
      openAdminLogin, closeAdminLogin,
      authenticateShopStaff, authenticateSuperAdmin, logoutAuth,
      activeTenantId, setActiveTenantId, lockedTenantId, urlShopParam, isResolvingShopLink, publicBaseUrl, setPublicBaseUrl, getTenantShareUrl,
      activeTenant, tenants, setTenants,
      updateTenant, toggleTenantStatus, deleteTenant,
      lang, setLang,
      isOnline, setIsOnline, offlineQueue,
      bullionRates, updateBullionRates,
      tenantCategories, addCategory, deleteCategory,
      products, addProduct, updateProduct, deleteProduct,
      invoices, createInvoice, updateInvoice, deleteInvoice,
      karigars, addKarigar, recordKarigarTx, karigarTransactions,
      kittyMembers, addKittyMember, payKittyInstallment,
      khataEntries, addKhataEntry,
      girviLoans, addGirviLoan, releaseGirviLoan,
      onlineLeads, addOnlineLead, updateLeadStatus,
      erpConfig, updateErpConfig,
      customerBag, addToCustomerBag, removeFromCustomerBag, clearCustomerBag,
      provisionTenantDemoData, syncSwarnaDemoCatalogToAllTenants, resetDemoData
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
