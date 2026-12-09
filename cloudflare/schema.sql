-- SwarnaCloud SaaS - Cloudflare D1 (SQLite) Relational Schema
-- Run via: npx wrangler d1 execute swarnacloud-db --remote --file=./cloudflare/schema.sql

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  gstin TEXT NOT NULL,
  hallmark_license TEXT NOT NULL,
  plan_tier TEXT NOT NULL,
  valid_till TEXT NOT NULL,
  status TEXT NOT NULL,
  logo TEXT NOT NULL,
  banner_headline TEXT NOT NULL,
  banner_subtitle TEXT NOT NULL,
  banner_offer TEXT NOT NULL,
  banner_image TEXT,
  primary_color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bullion_rates (
  tenant_id TEXT PRIMARY KEY,
  gold_24k REAL NOT NULL,
  gold_22k REAL NOT NULL,
  gold_18k REAL NOT NULL,
  gold_9kt REAL NOT NULL,
  silver_999 REAL NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_categories (
  tenant_id TEXT PRIMARY KEY,
  categories_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  sku TEXT NOT NULL,
  barcode TEXT NOT NULL,
  huid TEXT NOT NULL,
  hsn TEXT NOT NULL,
  category TEXT NOT NULL,
  purity TEXT NOT NULL,
  gross_weight REAL NOT NULL,
  stone_weight REAL NOT NULL,
  net_weight REAL NOT NULL,
  wastage_percent REAL NOT NULL,
  making_charge_type TEXT NOT NULL,
  making_charge_value REAL NOT NULL,
  pricing_mode TEXT,
  fixed_price REAL,
  stone_charges REAL NOT NULL,
  stock_qty INTEGER NOT NULL,
  reorder_alert INTEGER NOT NULL,
  location TEXT NOT NULL,
  image_url TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenant_id);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  invoice_no TEXT NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_gstin TEXT,
  customer_pan TEXT,
  items_json TEXT NOT NULL,
  old_gold_json TEXT,
  kitty_redemption_amount REAL,
  subtotal REAL NOT NULL,
  cgst REAL NOT NULL,
  sgst REAL NOT NULL,
  discount REAL NOT NULL,
  round_off REAL NOT NULL,
  grand_total REAL NOT NULL,
  amount_paid REAL,
  balance_due REAL,
  payment_mode TEXT NOT NULL,
  status TEXT NOT NULL,
  pan_alert_required INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON invoices(tenant_id);

CREATE TABLE IF NOT EXISTS karigars (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  fine_gold_balance REAL NOT NULL,
  cash_mazdoori_balance REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_karigars_tenant ON karigars(tenant_id);

CREATE TABLE IF NOT EXISTS karigar_transactions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  karigar_id TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  gross_wt REAL NOT NULL,
  tunch_percent REAL NOT NULL,
  pure_gold_wt REAL NOT NULL,
  wastage_allowed REAL NOT NULL,
  mazdoori_amount REAL NOT NULL,
  notes TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_karigar_tx_tenant ON karigar_transactions(tenant_id);

CREATE TABLE IF NOT EXISTS kitty_members (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  monthly_amount REAL NOT NULL,
  mode TEXT NOT NULL,
  total_months_paid INTEGER NOT NULL,
  gold_accumulated_grams REAL NOT NULL,
  cash_accumulated REAL NOT NULL,
  status TEXT NOT NULL,
  join_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_kitty_tenant ON kitty_members(tenant_id);

CREATE TABLE IF NOT EXISTS khata_entries (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  amount_due REAL NOT NULL,
  amount_paid REAL NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  notes TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_khata_tenant ON khata_entries(tenant_id);

CREATE TABLE IF NOT EXISTS girvi_loans (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  loan_no TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_id TEXT NOT NULL,
  ornament_desc TEXT NOT NULL,
  gross_weight REAL NOT NULL,
  net_weight REAL NOT NULL,
  gold_valuation REAL NOT NULL,
  principal_loan REAL NOT NULL,
  monthly_interest_rate REAL NOT NULL,
  packet_no TEXT NOT NULL,
  start_date TEXT NOT NULL,
  status TEXT NOT NULL,
  interest_paid_total REAL NOT NULL,
  released_date TEXT
);
CREATE INDEX IF NOT EXISTS idx_girvi_tenant ON girvi_loans(tenant_id);

CREATE TABLE IF NOT EXISTS online_leads (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  type TEXT NOT NULL,
  product_sku TEXT,
  product_title TEXT,
  preferred_date TEXT,
  notes TEXT NOT NULL,
  status TEXT NOT NULL,
  date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leads_tenant ON online_leads(tenant_id);

CREATE TABLE IF NOT EXISTS erp_configs (
  tenant_id TEXT PRIMARY KEY,
  target_erp TEXT NOT NULL,
  voucher_prefix TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  ledger_sales TEXT NOT NULL,
  ledger_cgst TEXT NOT NULL,
  ledger_sgst TEXT NOT NULL,
  ledger_old_gold TEXT NOT NULL,
  ledger_karigar TEXT NOT NULL,
  ledger_kitty TEXT NOT NULL,
  ledger_girvi TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_accounts (
  role_key TEXT PRIMARY KEY,
  email TEXT,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

