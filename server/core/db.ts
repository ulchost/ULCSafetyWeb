import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'ulc.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  dbInstance = db;
  return db;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key_name TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      company_name TEXT DEFAULT '',
      tax_office TEXT DEFAULT '',
      tax_no TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cms_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      menu_label TEXT NOT NULL,
      show_in_menu INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      section_type TEXT NOT NULL DEFAULT 'corporate',
      summary TEXT DEFAULT '',
      content TEXT NOT NULL,
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS legislation_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      law_no TEXT NOT NULL,
      law_date TEXT NOT NULL,
      summary TEXT NOT NULL,
      key_articles TEXT NOT NULL,
      official_source_name TEXT NOT NULL,
      official_source_url TEXT NOT NULL,
      last_verified_date TEXT NOT NULL,
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      parent_id INTEGER DEFAULT NULL,
      description TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      barcode TEXT DEFAULT '',
      category_id INTEGER NOT NULL,
      sub_category TEXT DEFAULT '',
      description TEXT NOT NULL,
      specs_json TEXT NOT NULL DEFAULT '{}',
      image_url TEXT DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      discount_price REAL DEFAULT NULL,
      vat_rate REAL NOT NULL DEFAULT 20,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      track_stock INTEGER NOT NULL DEFAULT 1,
      dimensions TEXT DEFAULT '',
      material TEXT DEFAULT '',
      color TEXT DEFAULT '',
      options_json TEXT NOT NULL DEFAULT '[]',
      variants_json TEXT NOT NULL DEFAULT '[]',
      lead_time TEXT DEFAULT '1-3 İş Günü',
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      slug TEXT NOT NULL UNIQUE,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_code TEXT NOT NULL UNIQUE,
      customer_type TEXT NOT NULL DEFAULT 'individual',
      full_name TEXT NOT NULL,
      company_name TEXT DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      city TEXT DEFAULT 'Adıyaman',
      district TEXT DEFAULT 'Merkez',
      tax_office TEXT DEFAULT '',
      tax_no TEXT DEFAULT '',
      tc_no_masked TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      user_id INTEGER DEFAULT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      tracking_token TEXT NOT NULL UNIQUE,
      customer_id INTEGER DEFAULT NULL,
      user_id INTEGER DEFAULT NULL,
      is_guest INTEGER NOT NULL DEFAULT 1,
      full_name TEXT NOT NULL,
      company_name TEXT DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      tax_office TEXT DEFAULT '',
      tax_no TEXT DEFAULT '',
      order_note TEXT DEFAULT '',
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      vat_total REAL NOT NULL,
      shipping_cost REAL NOT NULL DEFAULT 0,
      discount_total REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      order_status TEXT NOT NULL DEFAULT 'pending_payment',
      cargo_company TEXT DEFAULT '',
      cargo_tracking_no TEXT DEFAULT '',
      cargo_tracking_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      company_name TEXT DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      service_type TEXT NOT NULL,
      product_interest TEXT DEFAULT '',
      description TEXT NOT NULL,
      attachment_name TEXT DEFAULT '',
      contact_preference TEXT DEFAULT 'Telefon',
      status TEXT NOT NULL DEFAULT 'new',
      converted_job_id INTEGER DEFAULT NULL,
      converted_sale_id INTEGER DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      company_name TEXT DEFAULT '',
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      created_date TEXT NOT NULL DEFAULT (date('now')),
      planned_delivery_date TEXT DEFAULT '',
      completed_date TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Yeni İş',
      description TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      items_json TEXT NOT NULL DEFAULT '[]',
      services_json TEXT NOT NULL DEFAULT '[]',
      expenses_total REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      files_json TEXT NOT NULL DEFAULT '[]',
      delivery_info TEXT DEFAULT '',
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS cash_bank_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      account_type TEXT NOT NULL DEFAULT 'cash',
      bank_name TEXT DEFAULT '',
      iban TEXT DEFAULT '',
      balance REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_code TEXT NOT NULL UNIQUE,
      sale_type TEXT NOT NULL DEFAULT 'product',
      customer_id INTEGER DEFAULT NULL,
      customer_name TEXT NOT NULL,
      job_id INTEGER DEFAULT NULL,
      order_id INTEGER DEFAULT NULL,
      sale_date TEXT NOT NULL DEFAULT (date('now')),
      items_json TEXT NOT NULL DEFAULT '[]',
      subtotal REAL NOT NULL DEFAULT 0,
      vat_total REAL NOT NULL DEFAULT 0,
      discount_total REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      collection_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER DEFAULT NULL,
      sale_id INTEGER DEFAULT NULL,
      job_id INTEGER DEFAULT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL DEFAULT 'cash',
      account_id INTEGER NOT NULL,
      collection_date TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      expense_date TEXT NOT NULL DEFAULT (date('now')),
      amount REAL NOT NULL,
      vat_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      account_id INTEGER NOT NULL,
      description TEXT DEFAULT '',
      document_name TEXT DEFAULT '',
      job_id INTEGER DEFAULT NULL,
      customer_id INTEGER DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS account_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      tx_type TEXT NOT NULL,
      amount REAL NOT NULL,
      reference_type TEXT DEFAULT '',
      reference_id INTEGER DEFAULT NULL,
      description TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      template_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subject TEXT DEFAULT '',
      body TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      template_key TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'logged',
      error_message TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_username TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      ip_address TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
    CREATE INDEX IF NOT EXISTS idx_orders_token ON orders(tracking_token);
    CREATE INDEX IF NOT EXISTS idx_jobs_customer ON jobs(customer_id);
    CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);
    CREATE INDEX IF NOT EXISTS idx_collections_customer ON collections(customer_id);
  `);
}
