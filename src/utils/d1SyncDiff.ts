import {
  Tenant,
  BullionRates,
  Product,
  Invoice,
  Karigar,
  KarigarTransaction,
  KittyMember,
  KhataEntry,
  GirviLoan,
  OnlineLead,
  ERPConfig,
} from '../types';

export interface SyncSnapshot {
  tenants: Tenant[];
  bullionRates: Record<string, BullionRates>;
  tenantCategories: Record<string, string[]>;
  products: Product[];
  invoices: Invoice[];
  karigars: Karigar[];
  karigarTransactions: KarigarTransaction[];
  kittyMembers: KittyMember[];
  khataEntries: KhataEntry[];
  girviLoans: GirviLoan[];
  onlineLeads: OnlineLead[];
  erpConfig: Record<string, ERPConfig>;
}

export interface SyncDeltaPayload {
  mode: 'delta';
  upserts: {
    tenants?: Tenant[];
    bullionRates?: Record<string, BullionRates>;
    tenantCategories?: Record<string, string[]>;
    products?: Product[];
    invoices?: Invoice[];
    karigars?: Karigar[];
    karigarTransactions?: KarigarTransaction[];
    kittyMembers?: KittyMember[];
    khataEntries?: KhataEntry[];
    girviLoans?: GirviLoan[];
    onlineLeads?: OnlineLead[];
    erpConfig?: Record<string, ERPConfig>;
  };
  deletes: {
    tenants?: string[];
    bullionRates?: string[];
    tenantCategories?: string[];
    products?: string[];
    invoices?: string[];
    karigars?: string[];
    karigarTransactions?: string[];
    kittyMembers?: string[];
    khataEntries?: string[];
    girviLoans?: string[];
    onlineLeads?: string[];
    erpConfig?: string[];
  };
}

const diffArrayById = <T extends { id: string }>(
  prevArr: T[],
  nextArr: T[]
): { upserts: T[]; deletes: string[] } => {
  const prevMap = new Map<string, string>();
  for (const item of prevArr) {
    prevMap.set(item.id, JSON.stringify(item));
  }

  const nextIds = new Set<string>();
  const upserts: T[] = [];
  for (const item of nextArr) {
    nextIds.add(item.id);
    const serialized = JSON.stringify(item);
    if (prevMap.get(item.id) !== serialized) {
      upserts.push(item);
    }
  }

  const deletes: string[] = [];
  for (const item of prevArr) {
    if (!nextIds.has(item.id)) {
      deletes.push(item.id);
    }
  }

  return { upserts, deletes };
};

const diffRecordByKey = <T>(
  prevRec: Record<string, T>,
  nextRec: Record<string, T>
): { upserts: Record<string, T>; deletes: string[] } => {
  const upserts: Record<string, T> = {};
  const deletes: string[] = [];

  for (const [key, val] of Object.entries(nextRec)) {
    if (!(key in prevRec) || JSON.stringify(prevRec[key]) !== JSON.stringify(val)) {
      upserts[key] = val;
    }
  }

  for (const key of Object.keys(prevRec)) {
    if (!(key in nextRec)) {
      deletes.push(key);
    }
  }

  return { upserts, deletes };
};

export const computeSyncDelta = (
  prev: SyncSnapshot,
  next: SyncSnapshot
): { payload: SyncDeltaPayload; hasChanges: boolean } => {
  const upserts: SyncDeltaPayload['upserts'] = {};
  const deletes: SyncDeltaPayload['deletes'] = {};
  let hasChanges = false;

  const applyArrayDiff = <K extends keyof SyncSnapshot>(
    key: K,
    diff: { upserts: any[]; deletes: string[] }
  ) => {
    if (diff.upserts.length > 0) {
      (upserts as any)[key] = diff.upserts;
      hasChanges = true;
    }
    if (diff.deletes.length > 0) {
      (deletes as any)[key] = diff.deletes;
      hasChanges = true;
    }
  };

  const applyRecordDiff = <K extends keyof SyncSnapshot>(
    key: K,
    diff: { upserts: Record<string, any>; deletes: string[] }
  ) => {
    if (Object.keys(diff.upserts).length > 0) {
      (upserts as any)[key] = diff.upserts;
      hasChanges = true;
    }
    if (diff.deletes.length > 0) {
      (deletes as any)[key] = diff.deletes;
      hasChanges = true;
    }
  };

  applyArrayDiff('tenants', diffArrayById(prev.tenants, next.tenants));
  applyArrayDiff('products', diffArrayById(prev.products, next.products));
  applyArrayDiff('invoices', diffArrayById(prev.invoices, next.invoices));
  applyArrayDiff('karigars', diffArrayById(prev.karigars, next.karigars));
  applyArrayDiff(
    'karigarTransactions',
    diffArrayById(prev.karigarTransactions, next.karigarTransactions)
  );
  applyArrayDiff('kittyMembers', diffArrayById(prev.kittyMembers, next.kittyMembers));
  applyArrayDiff('khataEntries', diffArrayById(prev.khataEntries, next.khataEntries));
  applyArrayDiff('girviLoans', diffArrayById(prev.girviLoans, next.girviLoans));
  applyArrayDiff('onlineLeads', diffArrayById(prev.onlineLeads, next.onlineLeads));

  applyRecordDiff('bullionRates', diffRecordByKey(prev.bullionRates, next.bullionRates));
  applyRecordDiff('tenantCategories', diffRecordByKey(prev.tenantCategories, next.tenantCategories));
  applyRecordDiff('erpConfig', diffRecordByKey(prev.erpConfig, next.erpConfig));

  return {
    payload: { mode: 'delta', upserts, deletes },
    hasChanges,
  };
};
