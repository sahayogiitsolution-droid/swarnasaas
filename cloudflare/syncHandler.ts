// Shared Cloudflare D1 Delta Sync Handler with Server-Side Role & Tenant Access Control

import { resolveSessionFromRequest, VerifiedSession } from './authHandler';

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

let tenantSchemaVerified = false;

const ensureTenantSchema = async (db: D1Database): Promise<void> => {
  if (tenantSchemaVerified) return;
  const alterQueries = [
    'ALTER TABLE tenants ADD COLUMN banner_image TEXT',
    'ALTER TABLE products ADD COLUMN pricing_mode TEXT',
    'ALTER TABLE products ADD COLUMN fixed_price REAL',
  ];
  for (const sql of alterQueries) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists or table will be created separately
    }
  }
  tenantSchemaVerified = true;
};

const sanitizeBannerUrl = (raw?: string | null): string | null => {
  const val = String(raw || '').trim();
  if (!val) return null;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(val)) {
    return val.slice(0, 1_500_000);
  }
  if (val.startsWith('/') && !val.startsWith('//')) {
    return val.slice(0, 500);
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
  } catch {
    return null;
  }
  return null;
};

const buildUpsertStatements = (db: D1Database, data: any): D1PreparedStatement[] => {
  const statements: D1PreparedStatement[] = [];

  for (const t of data.tenants || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO tenants (id, name, owner_name, phone, whatsapp, city, state, gstin, hallmark_license, plan_tier, valid_till, status, logo, banner_headline, banner_subtitle, banner_offer, banner_image, primary_color)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          t.id, t.name, t.ownerName, t.phone, t.whatsapp, t.city, t.state,
          t.gstin, t.hallmarkLicense, t.planTier, t.validTill, t.status,
          t.logo, t.bannerHeadline, t.bannerSubtitle, t.bannerOffer, sanitizeBannerUrl(t.bannerImage), t.primaryColor
        )
    );
  }

  for (const [tenantId, r] of Object.entries<any>(data.bullionRates || {})) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO bullion_rates (tenant_id, gold_24k, gold_22k, gold_18k, gold_9kt, silver_999, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(tenantId, r.gold24k, r.gold22k, r.gold18k, r.gold9kt, r.silver999, r.updatedAt)
    );
  }

  for (const [tenantId, cats] of Object.entries<string[]>(data.tenantCategories || {})) {
    statements.push(
      db
        .prepare(`INSERT OR REPLACE INTO tenant_categories (tenant_id, categories_json) VALUES (?, ?)`)
        .bind(tenantId, JSON.stringify(cats || []))
    );
  }

  for (const p of data.products || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO products (id, tenant_id, sku, barcode, huid, hsn, category, purity, gross_weight, stone_weight, net_weight, wastage_percent, making_charge_type, making_charge_value, pricing_mode, fixed_price, stone_charges, stock_qty, reorder_alert, location, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          p.id, p.tenantId, p.sku, p.barcode, p.huid, p.hsn, p.category, p.purity,
          p.grossWeight, p.stoneWeight, p.netWeight, p.wastagePercent,
          p.makingChargeType, p.makingChargeValue,
          p.pricingMode || 'weight_based',
          p.fixedPrice !== undefined && p.fixedPrice !== null ? Number(p.fixedPrice) : null,
          p.stoneCharges,
          p.stockQty, p.reorderAlert, p.location, p.imageUrl
        )
    );
  }

  for (const inv of data.invoices || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO invoices (id, tenant_id, invoice_no, type, date, customer_name, customer_phone, customer_gstin, customer_pan, items_json, old_gold_json, kitty_redemption_amount, subtotal, cgst, sgst, discount, round_off, grand_total, amount_paid, balance_due, payment_mode, status, pan_alert_required)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          inv.id, inv.tenantId, inv.invoiceNo, inv.type, inv.date,
          inv.customerName, inv.customerPhone, inv.customerGstin || null, inv.customerPan || null,
          JSON.stringify(inv.items || []), inv.oldGoldExchange ? JSON.stringify(inv.oldGoldExchange) : null,
          inv.kittyRedemptionAmount ?? null, inv.subtotal, inv.cgst, inv.sgst, inv.discount, inv.roundOff,
          inv.grandTotal, inv.amountPaid ?? null, inv.balanceDue ?? null,
          inv.paymentMode, inv.status, inv.panAlertRequired ? 1 : 0
        )
    );
  }

  for (const k of data.karigars || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO karigars (id, tenant_id, name, phone, address, fine_gold_balance, cash_mazdoori_balance)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(k.id, k.tenantId, k.name, k.phone, k.address, k.fineGoldBalance, k.cashMazdooriBalance)
    );
  }

  for (const tx of data.karigarTransactions || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO karigar_transactions (id, tenant_id, karigar_id, date, type, gross_wt, tunch_percent, pure_gold_wt, wastage_allowed, mazdoori_amount, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(tx.id, tx.tenantId, tx.karigarId, tx.date, tx.type, tx.grossWt, tx.tunchPercent, tx.pureGoldWt, tx.wastageAllowed, tx.mazdooriAmount, tx.notes)
    );
  }

  for (const m of data.kittyMembers || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO kitty_members (id, tenant_id, member_name, phone, monthly_amount, mode, total_months_paid, gold_accumulated_grams, cash_accumulated, status, join_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(m.id, m.tenantId, m.memberName, m.phone, m.monthlyAmount, m.mode, m.totalMonthsPaid, m.goldAccumulatedGrams, m.cashAccumulated, m.status, m.joinDate)
    );
  }

  for (const kh of data.khataEntries || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO khata_entries (id, tenant_id, customer_name, phone, amount_due, amount_paid, type, date, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(kh.id, kh.tenantId, kh.customerName, kh.phone, kh.amountDue, kh.amountPaid, kh.type, kh.date, kh.notes)
    );
  }

  for (const g of data.girviLoans || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO girvi_loans (id, tenant_id, loan_no, customer_name, phone, address_id, ornament_desc, gross_weight, net_weight, gold_valuation, principal_loan, monthly_interest_rate, packet_no, start_date, status, interest_paid_total, released_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          g.id, g.tenantId, g.loanNo, g.customerName, g.phone, g.addressId, g.ornamentDesc,
          g.grossWeight, g.netWeight, g.goldValuation, g.principalLoan, g.monthlyInterestRate,
          g.packetNo, g.startDate, g.status, g.interestPaidTotal, g.releasedDate || null
        )
    );
  }

  for (const l of data.onlineLeads || []) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO online_leads (id, tenant_id, customer_name, phone, type, product_sku, product_title, preferred_date, notes, status, date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          l.id, l.tenantId, l.customerName, l.phone, l.type,
          l.productSku || null, l.productTitle || null, l.preferredDate || null,
          l.notes, l.status, l.date
        )
    );
  }

  for (const [tenantId, cfg] of Object.entries<any>(data.erpConfig || {})) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO erp_configs (tenant_id, target_erp, voucher_prefix, webhook_url, ledger_sales, ledger_cgst, ledger_sgst, ledger_old_gold, ledger_karigar, ledger_kitty, ledger_girvi)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          tenantId, cfg.targetErp, cfg.voucherPrefix, cfg.webhookUrl,
          cfg.ledgerSales, cfg.ledgerCgst, cfg.ledgerSgst, cfg.ledgerOldGold,
          cfg.ledgerKarigar, cfg.ledgerKitty, cfg.ledgerGirvi
        )
    );
  }

  return statements;
};

const DELETE_TABLE_SQL: Record<string, string> = {
  tenants: 'DELETE FROM tenants WHERE id = ?',
  bullionRates: 'DELETE FROM bullion_rates WHERE tenant_id = ?',
  tenantCategories: 'DELETE FROM tenant_categories WHERE tenant_id = ?',
  products: 'DELETE FROM products WHERE id = ?',
  invoices: 'DELETE FROM invoices WHERE id = ?',
  karigars: 'DELETE FROM karigars WHERE id = ?',
  karigarTransactions: 'DELETE FROM karigar_transactions WHERE id = ?',
  kittyMembers: 'DELETE FROM kitty_members WHERE id = ?',
  khataEntries: 'DELETE FROM khata_entries WHERE id = ?',
  girviLoans: 'DELETE FROM girvi_loans WHERE id = ?',
  onlineLeads: 'DELETE FROM online_leads WHERE id = ?',
  erpConfig: 'DELETE FROM erp_configs WHERE tenant_id = ?',
};

const SCOPED_SHOP_DELETE_SQL: Record<string, string> = {
  bullionRates: 'DELETE FROM bullion_rates WHERE tenant_id = ? AND tenant_id = ?',
  tenantCategories: 'DELETE FROM tenant_categories WHERE tenant_id = ? AND tenant_id = ?',
  products: 'DELETE FROM products WHERE id = ? AND tenant_id = ?',
  invoices: 'DELETE FROM invoices WHERE id = ? AND tenant_id = ?',
  karigars: 'DELETE FROM karigars WHERE id = ? AND tenant_id = ?',
  karigarTransactions: 'DELETE FROM karigar_transactions WHERE id = ? AND tenant_id = ?',
  kittyMembers: 'DELETE FROM kitty_members WHERE id = ? AND tenant_id = ?',
  khataEntries: 'DELETE FROM khata_entries WHERE id = ? AND tenant_id = ?',
  girviLoans: 'DELETE FROM girvi_loans WHERE id = ? AND tenant_id = ?',
  onlineLeads: 'DELETE FROM online_leads WHERE id = ? AND tenant_id = ?',
  erpConfig: 'DELETE FROM erp_configs WHERE tenant_id = ? AND tenant_id = ?',
};

const buildDeleteStatements = (
  db: D1Database,
  deletes: Record<string, string[]>,
  scopedShopId?: string | null
): D1PreparedStatement[] => {
  const statements: D1PreparedStatement[] = [];
  for (const [key, ids] of Object.entries(deletes || {})) {
    if (!Array.isArray(ids)) continue;
    if (scopedShopId) {
      const sql = SCOPED_SHOP_DELETE_SQL[key];
      if (!sql) continue;
      for (const id of ids) {
        statements.push(db.prepare(sql).bind(id, scopedShopId));
      }
    } else {
      const sql = DELETE_TABLE_SQL[key];
      if (!sql) continue;
      for (const id of ids) {
        statements.push(db.prepare(sql).bind(id));
      }
    }
  }
  return statements;
};

const validateShopUpsertScope = (upserts: any, shopId: string): boolean => {
  if (!upserts || typeof upserts !== 'object') return true;
  if (Array.isArray(upserts.tenants)) {
    for (const t of upserts.tenants) {
      if (!t || t.id !== shopId) return false;
    }
  }

  const tenantScopedArrays = [
    upserts.products,
    upserts.invoices,
    upserts.karigars,
    upserts.karigarTransactions,
    upserts.kittyMembers,
    upserts.khataEntries,
    upserts.girviLoans,
    upserts.onlineLeads,
  ];
  for (const arr of tenantScopedArrays) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || item.tenantId !== shopId) return false;
    }
  }

  const keyedMaps = [upserts.bullionRates, upserts.tenantCategories, upserts.erpConfig];
  for (const mp of keyedMaps) {
    if (!mp || typeof mp !== 'object') continue;
    for (const key of Object.keys(mp)) {
      if (key !== shopId) return false;
    }
  }
  return true;
};

export const handleSyncGet = async (
  db?: D1Database,
  request?: Request
): Promise<Response> => {
  if (!db) {
    return jsonResponse({ configured: false, hasData: false }, 200);
  }

  try {
    await ensureTenantSchema(db);
    const session: VerifiedSession | null = request
      ? await resolveSessionFromRequest(db, request)
      : null;

    const urlShop = request
      ? new URL(request.url).searchParams.get('shop')?.trim() || null
      : null;

    // Fetch public storefront tables first
    const [tenantsRes, ratesRes, catsRes, productsRes] = await Promise.all([
      db.prepare('SELECT * FROM tenants').all<any>(),
      db.prepare('SELECT * FROM bullion_rates').all<any>(),
      db.prepare('SELECT * FROM tenant_categories').all<any>(),
      db.prepare('SELECT * FROM products').all<any>(),
    ]);

    const allTenants = tenantsRes.results.map((r) => ({
      id: r.id,
      name: r.name,
      ownerName: r.owner_name,
      phone: r.phone,
      whatsapp: r.whatsapp,
      city: r.city,
      state: r.state,
      gstin: r.gstin,
      hallmarkLicense: r.hallmark_license,
      planTier: r.plan_tier,
      validTill: r.valid_till,
      status: r.status,
      logo: r.logo,
      bannerHeadline: r.banner_headline,
      bannerSubtitle: r.banner_subtitle,
      bannerOffer: r.banner_offer,
      bannerImage: r.banner_image || undefined,
      primaryColor: r.primary_color,
    }));

    if (allTenants.length === 0) {
      return jsonResponse({ configured: true, hasData: false });
    }

    const filterTenantId = session?.shopId
      ? session.shopId
      : !session?.isSuperAdmin && urlShop
      ? allTenants.find((t) => t.id.toLowerCase() === urlShop.toLowerCase())?.id || null
      : null;

    const tenants = filterTenantId
      ? allTenants.filter((t) => t.id === filterTenantId)
      : allTenants;

    const bullionRates: Record<string, any> = {};
    ratesRes.results.forEach((r) => {
      if (!filterTenantId || r.tenant_id === filterTenantId) {
        bullionRates[r.tenant_id] = {
          gold24k: r.gold_24k,
          gold22k: r.gold_22k,
          gold18k: r.gold_18k,
          gold9kt: r.gold_9kt,
          silver999: r.silver_999,
          updatedAt: r.updated_at,
        };
      }
    });

    const tenantCategories: Record<string, string[]> = {};
    catsRes.results.forEach((r) => {
      if (!filterTenantId || r.tenant_id === filterTenantId) {
        tenantCategories[r.tenant_id] = JSON.parse(r.categories_json || '[]');
      }
    });

    const products = productsRes.results
      .filter((r) => !filterTenantId || r.tenant_id === filterTenantId)
      .map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        sku: r.sku,
        barcode: r.barcode,
        huid: r.huid,
        hsn: r.hsn,
        category: r.category,
        purity: r.purity,
        grossWeight: r.gross_weight,
        stoneWeight: r.stone_weight,
        netWeight: r.net_weight,
        wastagePercent: r.wastage_percent,
        makingChargeType: r.making_charge_type,
        makingChargeValue: r.making_charge_value,
        pricingMode: r.pricing_mode === 'fixed_price' ? 'fixed_price' : 'weight_based',
        fixedPrice: r.fixed_price !== null && r.fixed_price !== undefined ? Number(r.fixed_price) : undefined,
        stoneCharges: r.stone_charges,
        stockQty: r.stock_qty,
        reorderAlert: r.reorder_alert,
        location: r.location,
        imageUrl: r.image_url,
      }));

    // Unauthenticated visitors ONLY receive public storefront catalog & bullion rates
    if (!session) {
      return jsonResponse({
        configured: true,
        hasData: true,
        scope: 'public',
        data: {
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
        },
      });
    }

    // Authenticated (Super Admin = all tenants; Shop Staff = strictly single tenantId)
    const shopId = session.shopId;
    const [
      invoicesRes,
      karigarsRes,
      karigarTxRes,
      kittyRes,
      khataRes,
      girviRes,
      leadsRes,
      erpRes,
    ] = await Promise.all([
      shopId
        ? db.prepare('SELECT * FROM invoices WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM invoices').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM karigars WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM karigars').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM karigar_transactions WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM karigar_transactions').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM kitty_members WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM kitty_members').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM khata_entries WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM khata_entries').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM girvi_loans WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM girvi_loans').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM online_leads WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM online_leads').all<any>(),
      shopId
        ? db.prepare('SELECT * FROM erp_configs WHERE tenant_id = ?').bind(shopId).all<any>()
        : db.prepare('SELECT * FROM erp_configs').all<any>(),
    ]);

    const invoices = invoicesRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      invoiceNo: r.invoice_no,
      type: r.type,
      date: r.date,
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      customerGstin: r.customer_gstin || undefined,
      customerPan: r.customer_pan || undefined,
      items: JSON.parse(r.items_json || '[]'),
      oldGoldExchange: r.old_gold_json ? JSON.parse(r.old_gold_json) : undefined,
      kittyRedemptionAmount: r.kitty_redemption_amount ?? undefined,
      subtotal: r.subtotal,
      cgst: r.cgst,
      sgst: r.sgst,
      discount: r.discount,
      roundOff: r.round_off,
      grandTotal: r.grand_total,
      amountPaid: r.amount_paid ?? undefined,
      balanceDue: r.balance_due ?? undefined,
      paymentMode: r.payment_mode,
      status: r.status,
      panAlertRequired: Boolean(r.pan_alert_required),
    }));

    const karigars = karigarsRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      name: r.name,
      phone: r.phone,
      address: r.address,
      fineGoldBalance: r.fine_gold_balance,
      cashMazdooriBalance: r.cash_mazdoori_balance,
    }));

    const karigarTransactions = karigarTxRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      karigarId: r.karigar_id,
      date: r.date,
      type: r.type,
      grossWt: r.gross_wt,
      tunchPercent: r.tunch_percent,
      pureGoldWt: r.pure_gold_wt,
      wastageAllowed: r.wastage_allowed,
      mazdooriAmount: r.mazdoori_amount,
      notes: r.notes,
    }));

    const kittyMembers = kittyRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      memberName: r.member_name,
      phone: r.phone,
      monthlyAmount: r.monthly_amount,
      mode: r.mode,
      totalMonthsPaid: r.total_months_paid,
      goldAccumulatedGrams: r.gold_accumulated_grams,
      cashAccumulated: r.cash_accumulated,
      status: r.status,
      joinDate: r.join_date,
    }));

    const khataEntries = khataRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      customerName: r.customer_name,
      phone: r.phone,
      amountDue: r.amount_due,
      amountPaid: r.amount_paid,
      type: r.type,
      date: r.date,
      notes: r.notes,
    }));

    const girviLoans = girviRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      loanNo: r.loan_no,
      customerName: r.customer_name,
      phone: r.phone,
      addressId: r.address_id,
      ornamentDesc: r.ornament_desc,
      grossWeight: r.gross_weight,
      netWeight: r.net_weight,
      goldValuation: r.gold_valuation,
      principalLoan: r.principal_loan,
      monthlyInterestRate: r.monthly_interest_rate,
      packetNo: r.packet_no,
      startDate: r.start_date,
      status: r.status,
      interestPaidTotal: r.interest_paid_total,
      releasedDate: r.released_date || undefined,
    }));

    const onlineLeads = leadsRes.results.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      customerName: r.customer_name,
      phone: r.phone,
      type: r.type,
      productSku: r.product_sku || undefined,
      productTitle: r.product_title || undefined,
      preferredDate: r.preferred_date || undefined,
      notes: r.notes,
      status: r.status,
      date: r.date,
    }));

    const erpConfig: Record<string, any> = {};
    erpRes.results.forEach((r) => {
      erpConfig[r.tenant_id] = {
        tenantId: r.tenant_id,
        targetErp: r.target_erp,
        voucherPrefix: r.voucher_prefix,
        webhookUrl: r.webhook_url,
        ledgerSales: r.ledger_sales,
        ledgerCgst: r.ledger_cgst,
        ledgerSgst: r.ledger_sgst,
        ledgerOldGold: r.ledger_old_gold,
        ledgerKarigar: r.ledger_karigar,
        ledgerKitty: r.ledger_kitty,
        ledgerGirvi: r.ledger_girvi,
      };
    });

    return jsonResponse({
      configured: true,
      hasData: true,
      scope: session.isSuperAdmin ? 'super_admin' : 'shop',
      data: {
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
      },
    });
  } catch {
    return jsonResponse({ configured: true, error: 'Database read failed.' }, 500);
  }
};

export const handleSyncPost = async (db: D1Database | undefined, request: Request): Promise<Response> => {
  if (!db) {
    return jsonResponse({ configured: false }, 200);
  }

  try {
    await ensureTenantSchema(db);
    let payload: any;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ configured: true, error: 'Invalid JSON payload.' }, 400);
    }

    const session = await resolveSessionFromRequest(db, request);
    let statements: D1PreparedStatement[] = [];

    if (payload.mode === 'replace') {
      if (!session?.isSuperAdmin) {
        return jsonResponse({ configured: true, error: 'Super Admin authentication required.' }, 403);
      }
      statements = [
        db.prepare('DELETE FROM tenants'),
        db.prepare('DELETE FROM bullion_rates'),
        db.prepare('DELETE FROM tenant_categories'),
        db.prepare('DELETE FROM products'),
        db.prepare('DELETE FROM invoices'),
        db.prepare('DELETE FROM karigars'),
        db.prepare('DELETE FROM karigar_transactions'),
        db.prepare('DELETE FROM kitty_members'),
        db.prepare('DELETE FROM khata_entries'),
        db.prepare('DELETE FROM girvi_loans'),
        db.prepare('DELETE FROM online_leads'),
        db.prepare('DELETE FROM erp_configs'),
        ...buildUpsertStatements(db, payload.data || payload),
      ];
    } else if (payload.mode === 'seed') {
      const existingTenants = await db.prepare('SELECT id FROM tenants LIMIT 1').all<{ id: string }>();
      if (existingTenants.results.length > 0 && !session?.isSuperAdmin) {
        return jsonResponse({ configured: true, error: 'Database already initialized.' }, 403);
      }
      statements = buildUpsertStatements(db, payload.data || payload);
    } else if (payload.mode === 'delta') {
      const deletes = payload.deletes || {};
      const upserts = payload.upserts || {};

      if (!session) {
        // Public storefront visitors may ONLY submit customer leads (no deletes, no other tables)
        const hasDeletes = Object.values(deletes).some((v) => Array.isArray(v) && v.length > 0);
        const upsertKeys = Object.keys(upserts).filter((k) => {
          const val = upserts[k];
          return Array.isArray(val) ? val.length > 0 : val && Object.keys(val).length > 0;
        });

        if (hasDeletes || upsertKeys.some((k) => k !== 'onlineLeads')) {
          return jsonResponse({ configured: true, error: 'Authentication required for ERP modifications.' }, 401);
        }

        const leads = Array.isArray(upserts.onlineLeads) ? upserts.onlineLeads : [];
        if (leads.length === 0) {
          return jsonResponse({ configured: true, ok: true, writes: 0 });
        }
        if (leads.length > 5) {
          return jsonResponse({ configured: true, error: 'Too many leads in single request.' }, 400);
        }

        const sanitizedLeads = leads.map((l: any) => ({
          id: String(l.id || `lead-${Date.now()}`).slice(0, 64),
          tenantId: String(l.tenantId || '').slice(0, 64),
          customerName: String(l.customerName || '').slice(0, 120),
          phone: String(l.phone || '').slice(0, 32),
          type: l.type === 'visit_booking' ? 'visit_booking' : 'order',
          productSku: l.productSku ? String(l.productSku).slice(0, 64) : undefined,
          productTitle: l.productTitle ? String(l.productTitle).slice(0, 160) : undefined,
          preferredDate: l.preferredDate ? String(l.preferredDate).slice(0, 32) : undefined,
          notes: String(l.notes || '').slice(0, 500),
          status: 'new',
          date: new Date().toISOString().split('T')[0],
        }));

        statements = buildUpsertStatements(db, { onlineLeads: sanitizedLeads });
      } else if (session.shopId) {
        if (Array.isArray(deletes.tenants) && deletes.tenants.length > 0) {
          return jsonResponse({ configured: true, error: 'Forbidden: Shop session cannot delete tenants.' }, 403);
        }
        if (!validateShopUpsertScope(upserts, session.shopId)) {
          return jsonResponse({ configured: true, error: 'Forbidden: Cross-tenant write rejected.' }, 403);
        }

        // Shops may only update their own storefront banner/branding fields, never subscription plan/status
        const shopBrandingStatements: D1PreparedStatement[] = [];
        if (Array.isArray(upserts.tenants)) {
          for (const t of upserts.tenants) {
            if (t?.id === session.shopId) {
              shopBrandingStatements.push(
                db
                  .prepare(
                    `UPDATE tenants
                     SET banner_headline = ?, banner_subtitle = ?, banner_offer = ?, banner_image = ?, logo = ?, primary_color = ?
                     WHERE id = ?`
                  )
                  .bind(
                    String(t.bannerHeadline || '').slice(0, 160),
                    String(t.bannerSubtitle || '').slice(0, 260),
                    String(t.bannerOffer || '').slice(0, 140),
                    sanitizeBannerUrl(t.bannerImage),
                    sanitizeBannerUrl(t.logo) || String(t.logo || ''),
                    String(t.primaryColor || '#b45309').slice(0, 32),
                    session.shopId
                  )
              );
            }
          }
        }
        const upsertsWithoutTenants = { ...upserts, tenants: [] };

        statements = [
          ...buildDeleteStatements(db, deletes, session.shopId),
          ...shopBrandingStatements,
          ...buildUpsertStatements(db, upsertsWithoutTenants),
        ];
      } else {
        // Super Admin full control
        statements = [
          ...buildDeleteStatements(db, deletes),
          ...buildUpsertStatements(db, upserts),
        ];
      }
    } else {
      if (!session?.isSuperAdmin) {
        return jsonResponse({ configured: true, error: 'Super Admin authentication required.' }, 403);
      }
      statements = buildUpsertStatements(db, payload.data || payload);
    }

    if (statements.length === 0) {
      return jsonResponse({ configured: true, ok: true, writes: 0 });
    }

    const CHUNK_SIZE = 80;
    for (let i = 0; i < statements.length; i += CHUNK_SIZE) {
      await db.batch(statements.slice(i, i + CHUNK_SIZE));
    }

    return jsonResponse({ configured: true, ok: true, writes: statements.length });
  } catch {
    return jsonResponse({ configured: true, error: 'Database write failed.' }, 500);
  }
};
