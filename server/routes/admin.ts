import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from '../core/db';
import {
  hashPassword,
  resolveSafeUploadPath,
  sanitizeSlug,
  validateSqlImportContent,
} from '../core/security';
import {
  calculateCustomerLedger,
  calculateJobFinancials,
  calculateProfitLossSummary,
  maskTcKimlik,
  roundMoney,
} from '../utils/accounting';
import { requireAdmin } from './auth';

function audit(actor: string, action: string, entityType: string, entityId: string, details: string): void {
  const db = getDb();
  db.prepare('INSERT INTO audit_logs (actor_username, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
    actor, action, entityType, entityId, details
  );
}

export function createAdminRouter(): Router {
  const router = Router();
  router.use(requireAdmin);

  // 1. Dashboard KPIs
  router.get('/dashboard', (_req, res) => {
    const db = getDb();
    const salesAll = db.prepare("SELECT total_amount, paid_amount, sale_date, status FROM sales").all() as Array<{
      total_amount: number; paid_amount: number; sale_date: string; status: string;
    }>;
    const todayIso = new Date().toISOString().slice(0, 10);
    const monthPrefix = todayIso.slice(0, 7);

    const activeSales = salesAll.filter((s) => s.status === 'active');
    const totalSales = roundMoney(activeSales.reduce((a, s) => a + s.total_amount, 0));
    const todaySales = roundMoney(activeSales.filter((s) => s.sale_date === todayIso).reduce((a, s) => a + s.total_amount, 0));
    const monthSales = roundMoney(activeSales.filter((s) => s.sale_date.startsWith(monthPrefix)).reduce((a, s) => a + s.total_amount, 0));

    const orders = db.prepare('SELECT order_status, payment_status FROM orders').all() as Array<{
      order_status: string; payment_status: string;
    }>;
    const pendingOrders = orders.filter((o) => ['pending_payment', 'preparing'].includes(o.order_status)).length;
    const awaitingPaymentOrders = orders.filter((o) => o.payment_status === 'pending' && o.order_status !== 'cancelled').length;
    const readyToShipOrders = orders.filter((o) => o.order_status === 'preparing').length;
    const completedOrders = orders.filter((o) => o.order_status === 'delivered').length;

    const customers = db.prepare('SELECT is_active, created_at FROM customers').all() as Array<{
      is_active: number; created_at: string;
    }>;
    const activeCustomers = customers.filter((c) => c.is_active === 1).length;
    const newCustomers = customers.filter((c) => c.created_at.startsWith(monthPrefix)).length;

    const jobs = db.prepare('SELECT status FROM jobs').all() as Array<{ status: string }>;
    const pendingJobs = jobs.filter((j) => ['Yeni İş', 'Teklif Hazırlanıyor', 'Teklif Verildi', 'Onay Bekliyor', 'Beklemede'].includes(j.status)).length;
    const activeJobs = jobs.filter((j) => ['Onaylandı', 'Tasarım Aşamasında', 'Baskı Aşamasında', 'Uygulama Aşamasında'].includes(j.status)).length;
    const completedJobs = jobs.filter((j) => ['Tamamlandı', 'Teslim Edildi'].includes(j.status)).length;

    const collectionsSum = (db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM collections WHERE status = 'active'").get() as { total: number }).total;
    const expensesSum = (db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE status = 'active'").get() as { total: number }).total;
    const accounts = db.prepare('SELECT id, name, account_type, balance FROM cash_bank_accounts WHERE is_active = 1').all() as Array<{
      id: number; name: string; account_type: string; balance: number;
    }>;
    const cashBalance = roundMoney(accounts.reduce((a, b) => a + b.balance, 0));
    const totalReceivables = roundMoney(Math.max(0, totalSales - collectionsSum));

    const lowStockProducts = db.prepare('SELECT id, name, sku, stock_qty FROM products WHERE track_stock = 1 AND stock_qty <= 15 ORDER BY stock_qty ASC LIMIT 8').all();
    const totalProducts = (db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number }).cnt;

    res.json({
      kpis: {
        totalSales,
        todaySales,
        monthSales,
        pendingOrders,
        awaitingPaymentOrders,
        readyToShipOrders,
        completedOrders,
        activeCustomers,
        newCustomers,
        pendingJobs,
        activeJobs,
        completedJobs,
        totalCollections: roundMoney(collectionsSum),
        totalReceivables,
        totalExpenses: roundMoney(expensesSum),
        cashBalance,
        totalProducts,
      },
      accounts,
      lowStockProducts,
    });
  });

  // 2. Categories & Products
  router.get('/categories', (_req, res) => {
    const db = getDb();
    res.json({ categories: db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all() });
  });

  router.post('/categories', (req, res) => {
    const { name, description, sort_order, is_active } = req.body || {};
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'Kategori adı zorunludur.' });
      return;
    }
    const db = getDb();
    const slug = sanitizeSlug(name) || `kat-${Date.now()}`;
    const info = db
      .prepare('INSERT INTO categories (name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?)')
      .run(name.trim(), slug, String(description || ''), Number(sort_order || 0), is_active === 0 ? 0 : 1);
    audit(req.authUser!.username, 'CREATE_CATEGORY', 'categories', String(info.lastInsertRowid), name.trim());
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.put('/categories/:id', (req, res) => {
    const id = Number(req.params.id);
    const { name, description, sort_order, is_active } = req.body || {};
    const db = getDb();
    db.prepare('UPDATE categories SET name = ?, description = ?, sort_order = ?, is_active = ? WHERE id = ?').run(
      String(name || '').trim(),
      String(description || ''),
      Number(sort_order || 0),
      is_active ? 1 : 0,
      id
    );
    audit(req.authUser!.username, 'UPDATE_CATEGORY', 'categories', String(id), String(name));
    res.json({ success: true });
  });

  router.delete('/categories/:id', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const inUse = db.prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?').get(id) as { cnt: number };
    if (inUse.cnt > 0) {
      res.status(409).json({ error: 'Bu kategoriye bağlı ürünler bulunduğu için silinemez.' });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    audit(req.authUser!.username, 'DELETE_CATEGORY', 'categories', String(id), 'Kategori silindi');
    res.json({ success: true });
  });

  router.get('/products', (_req, res) => {
    const db = getDb();
    const products = db
      .prepare('SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.sort_order ASC, p.id DESC')
      .all();
    res.json({ products });
  });

  router.post('/products', (req, res) => {
    const b = req.body || {};
    if (!b.name || !b.category_id) {
      res.status(400).json({ error: 'Ürün adı ve kategori zorunludur.' });
      return;
    }
    const db = getDb();
    const code = String(b.code || `ULC-${crypto.randomBytes(2).toString('hex').toUpperCase()}`).trim();
    const sku = String(b.sku || `SKU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`).trim();
    const slug = sanitizeSlug(String(b.slug || b.name)) || `urun-${Date.now()}`;
    const info = db
      .prepare(`
        INSERT INTO products (
          name, code, sku, barcode, category_id, sub_category, description, specs_json, image_url,
          price, discount_price, vat_rate, stock_qty, track_stock, dimensions, material, color,
          options_json, lead_time, seo_title, seo_description, slug, is_active, is_featured, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        String(b.name).trim(),
        code,
        sku,
        String(b.barcode || ''),
        Number(b.category_id),
        String(b.sub_category || ''),
        String(b.description || ''),
        JSON.stringify(b.specs || {}),
        String(b.image_url || '/src/assets/images/product_safety_signs_1795913387455.jpg'),
        Number(b.price || 0),
        b.discount_price ? Number(b.discount_price) : null,
        Number(b.vat_rate ?? 20),
        Number(b.stock_qty || 0),
        b.track_stock === false || b.track_stock === 0 ? 0 : 1,
        String(b.dimensions || ''),
        String(b.material || ''),
        String(b.color || ''),
        JSON.stringify(Array.isArray(b.options) ? b.options : []),
        String(b.lead_time || '1-3 İş Günü'),
        String(b.seo_title || `${b.name} | ULCStore`),
        String(b.seo_description || String(b.description || '').slice(0, 155)),
        slug,
        b.is_active === false || b.is_active === 0 ? 0 : 1,
        b.is_featured ? 1 : 0,
        Number(b.sort_order || 0)
      );
    audit(req.authUser!.username, 'CREATE_PRODUCT', 'products', String(info.lastInsertRowid), String(b.name));
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.put('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const b = req.body || {};
    const db = getDb();
    db.prepare(`
      UPDATE products SET
        name = ?, code = ?, category_id = ?, sub_category = ?, description = ?, image_url = ?,
        price = ?, discount_price = ?, vat_rate = ?, stock_qty = ?, track_stock = ?,
        dimensions = ?, material = ?, color = ?, lead_time = ?, is_active = ?, is_featured = ?
      WHERE id = ?
    `).run(
      String(b.name || '').trim(),
      String(b.code || '').trim(),
      Number(b.category_id || 1),
      String(b.sub_category || ''),
      String(b.description || ''),
      String(b.image_url || ''),
      Number(b.price || 0),
      b.discount_price ? Number(b.discount_price) : null,
      Number(b.vat_rate ?? 20),
      Number(b.stock_qty || 0),
      b.track_stock ? 1 : 0,
      String(b.dimensions || ''),
      String(b.material || ''),
      String(b.color || ''),
      String(b.lead_time || '1-3 İş Günü'),
      b.is_active ? 1 : 0,
      b.is_featured ? 1 : 0,
      id
    );
    audit(req.authUser!.username, 'UPDATE_PRODUCT', 'products', String(id), String(b.name));
    res.json({ success: true });
  });

  router.delete('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    audit(req.authUser!.username, 'DELETE_PRODUCT', 'products', String(id), 'Ürün silindi');
    res.json({ success: true });
  });

  // 3. Orders & Cargo
  router.get('/orders', (_req, res) => {
    const db = getDb();
    res.json({ orders: db.prepare('SELECT * FROM orders ORDER BY id DESC').all() });
  });

  router.patch('/orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const { order_status, payment_status, cargo_company, cargo_tracking_no, cargo_tracking_url, sendNotification } = req.body || {};
    const db = getDb();
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Sipariş bulunamadı.' });
      return;
    }

    const nextOrderStatus = order_status || existing.order_status;
    const nextPayStatus = payment_status || existing.payment_status;
    const nextCargo = cargo_company ?? existing.cargo_company;
    const nextTrackNo = cargo_tracking_no ?? existing.cargo_tracking_no;
    const nextTrackUrl = cargo_tracking_url ?? existing.cargo_tracking_url;

    db.prepare(`
      UPDATE orders
      SET order_status = ?, payment_status = ?, cargo_company = ?, cargo_tracking_no = ?, cargo_tracking_url = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(nextOrderStatus, nextPayStatus, nextCargo, nextTrackNo, nextTrackUrl, id);

    // If payment just confirmed, record collection if none recorded for linked sale
    if (existing.payment_status !== 'paid' && nextPayStatus === 'paid') {
      const sale = db.prepare("SELECT id, total_amount FROM sales WHERE order_id = ? AND status = 'active' LIMIT 1").get(id) as
        | { id: number; total_amount: number }
        | undefined;
      if (sale) {
        db.prepare('UPDATE sales SET paid_amount = ? WHERE id = ?').run(sale.total_amount, sale.id);
        const colCode = `TAH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const accId = existing.payment_method === 'cash' ? 1 : 2;
        db.prepare(`
          INSERT INTO collections (collection_code, customer_id, sale_id, amount, method, account_id, notes, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
        `).run(colCode, existing.customer_id ? Number(existing.customer_id) : null, sale.id, sale.total_amount, String(existing.payment_method), accId, `${existing.order_code} ödeme onayı`);
        db.prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?').run(sale.total_amount, accId);
      }
    }

    if (sendNotification) {
      db.prepare('INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)').run(
        'sms',
        String(existing.phone),
        'sms_order_shipped',
        '',
        `${existing.order_code} siparis durumu: ${nextOrderStatus}. Kargo: ${nextCargo} ${nextTrackNo}`,
        'logged_simulation'
      );
      db.prepare('INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)').run(
        'email',
        String(existing.email),
        'email_order_updated',
        `Sipariş Durumu Güncellendi (${existing.order_code})`,
        `Sipariş durumunuz "${nextOrderStatus}" olarak güncellendi. Kargo: ${nextCargo} Takip No: ${nextTrackNo}`,
        'logged_simulation'
      );
    }

    audit(req.authUser!.username, 'UPDATE_ORDER', 'orders', String(id), `Durum: ${nextOrderStatus}, Ödeme: ${nextPayStatus}`);
    res.json({ success: true });
  });

  // 4. Quotes & Convert
  router.get('/quotes', (_req, res) => {
    const db = getDb();
    res.json({ quotes: db.prepare('SELECT * FROM quotes ORDER BY id DESC').all() });
  });

  router.patch('/quotes/:id', (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const db = getDb();
    db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(String(status || 'reviewing'), id);
    audit(req.authUser!.username, 'UPDATE_QUOTE', 'quotes', String(id), String(status));
    res.json({ success: true });
  });

  router.post('/quotes/:id/convert', (req, res) => {
    const id = Number(req.params.id);
    const { targetType, amount } = req.body || {};
    const db = getDb();
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!quote) {
      res.status(404).json({ error: 'Teklif kaydı bulunamadı.' });
      return;
    }

    // Find or create customer
    let cust = db.prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1').get(String(quote.phone)) as { id: number } | undefined;
    if (!cust) {
      const cCode = `MUS-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const cInfo = db
        .prepare('INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email) VALUES (?, ?, ?, ?, ?, ?)')
        .run(
          cCode,
          quote.company_name ? 'corporate' : 'individual',
          String(quote.full_name),
          String(quote.company_name || ''),
          String(quote.phone),
          String(quote.email || '')
        );
      cust = { id: Number(cInfo.lastInsertRowid) };
    }

    const total = Math.max(0, Number(amount || 0));
    if (targetType === 'sale') {
      const saleCode = `SAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const sInfo = db
        .prepare(`
          INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, items_json, subtotal, vat_total, total_amount, paid_amount, payment_method, description, status)
          VALUES (?, 'service', ?, ?, ?, ?, ?, ?, 0, 'bank_transfer', ?, 'active')
        `)
        .run(
          saleCode,
          cust.id,
          String(quote.company_name || quote.full_name),
          JSON.stringify([{ name: String(quote.service_type), qty: 1, unitPrice: total }]),
          total,
          0,
          total,
          `${quote.quote_code} teklifinden dönüştürüldü`
        );
      db.prepare("UPDATE quotes SET status = 'converted', converted_sale_id = ? WHERE id = ?").run(Number(sInfo.lastInsertRowid), id);
      audit(req.authUser!.username, 'CONVERT_QUOTE_TO_SALE', 'quotes', String(id), saleCode);
      res.json({ success: true, saleCode });
      return;
    }

    const jobCode = `IS-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const jInfo = db
      .prepare(`
        INSERT INTO jobs (job_code, customer_id, company_name, title, category, status, description, total_amount, paid_amount)
        VALUES (?, ?, ?, ?, ?, 'Onaylandı', ?, ?, 0)
      `)
      .run(
        jobCode,
        cust.id,
        String(quote.company_name || quote.full_name),
        `${quote.service_type} — ${quote.company_name || quote.full_name}`,
        String(quote.service_type),
        String(quote.description),
        total
      );
    db.prepare("UPDATE quotes SET status = 'converted', converted_job_id = ? WHERE id = ?").run(Number(jInfo.lastInsertRowid), id);
    audit(req.authUser!.username, 'CONVERT_QUOTE_TO_JOB', 'quotes', String(id), jobCode);
    res.json({ success: true, jobCode });
  });

  // 5. Customers & Detailed Ledger
  router.get('/customers', (_req, res) => {
    const db = getDb();
    const customers = db.prepare('SELECT * FROM customers ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    const enriched = customers.map((c) => {
      const sales = db.prepare('SELECT total_amount, status FROM sales WHERE customer_id = ?').all(Number(c.id)) as Array<{
        total_amount: number; status: 'active' | 'reversed';
      }>;
      const collections = db.prepare('SELECT amount, status FROM collections WHERE customer_id = ?').all(Number(c.id)) as Array<{
        amount: number; status: 'active' | 'reversed';
      }>;
      const ledger = calculateCustomerLedger(
        sales.map((s) => ({ totalAmount: s.total_amount, status: s.status })),
        collections.map((col) => ({ amount: col.amount, status: col.status }))
      );
      return { ...c, ledger };
    });
    res.json({ customers: enriched });
  });

  router.get('/customers/:id', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    if (!customer) {
      res.status(404).json({ error: 'Müşteri bulunamadı.' });
      return;
    }
    const orders = db.prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC').all(id);
    const jobs = db.prepare('SELECT * FROM jobs WHERE customer_id = ? ORDER BY id DESC').all(id);
    const sales = db.prepare('SELECT * FROM sales WHERE customer_id = ? ORDER BY id DESC').all(id) as Array<{
      id: number; total_amount: number; status: 'active' | 'reversed';
    }>;
    const collections = db.prepare('SELECT * FROM collections WHERE customer_id = ? ORDER BY id DESC').all(id) as Array<{
      id: number; amount: number; status: 'active' | 'reversed';
    }>;
    const ledger = calculateCustomerLedger(
      sales.map((s) => ({ totalAmount: s.total_amount, status: s.status })),
      collections.map((c) => ({ amount: c.amount, status: c.status }))
    );
    res.json({ customer, orders, jobs, sales, collections, ledger });
  });

  router.post('/customers', (req, res) => {
    const b = req.body || {};
    if (!b.full_name || !b.phone) {
      res.status(400).json({ error: 'Ad soyad ve telefon zorunludur.' });
      return;
    }
    const db = getDb();
    const code = `MUS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const info = db
      .prepare(`
        INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, tc_no_masked, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        code,
        b.customer_type === 'corporate' ? 'corporate' : 'individual',
        String(b.full_name).trim(),
        String(b.company_name || '').trim(),
        String(b.phone).trim(),
        String(b.email || '').trim(),
        String(b.address || '').trim(),
        String(b.city || 'Adıyaman').trim(),
        String(b.district || 'Merkez').trim(),
        String(b.tax_office || '').trim(),
        String(b.tax_no || '').trim(),
        b.tc_no ? maskTcKimlik(String(b.tc_no)) : '',
        String(b.notes || '').trim()
      );
    audit(req.authUser!.username, 'CREATE_CUSTOMER', 'customers', String(info.lastInsertRowid), String(b.full_name));
    res.status(201).json({ id: Number(info.lastInsertRowid), customer_code: code });
  });

  // 6. Jobs & Services Tracking
  router.get('/jobs', (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT j.*, c.full_name AS customer_name, c.phone AS customer_phone
        FROM jobs j
        LEFT JOIN customers c ON c.id = j.customer_id
        ORDER BY j.id DESC
      `)
      .all() as Array<Record<string, unknown>>;
    const jobs = rows.map((j) => ({
      ...j,
      financials: calculateJobFinancials(
        Number(j.total_amount || 0),
        Number(j.paid_amount || 0),
        Number(j.expenses_total || 0)
      ),
    }));
    res.json({ jobs });
  });

  router.post('/jobs', (req, res) => {
    const b = req.body || {};
    if (!b.customer_id || !b.title) {
      res.status(400).json({ error: 'Müşteri ve iş tanımı zorunludur.' });
      return;
    }
    const db = getDb();
    const cust = db.prepare('SELECT company_name, full_name FROM customers WHERE id = ?').get(Number(b.customer_id)) as
      | { company_name: string; full_name: string }
      | undefined;
    if (!cust) {
      res.status(404).json({ error: 'Seçilen müşteri bulunamadı.' });
      return;
    }
    const jobCode = `IS-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const info = db
      .prepare(`
        INSERT INTO jobs (job_code, customer_id, company_name, title, category, planned_delivery_date, status, description, notes, total_amount, paid_amount, expenses_total, delivery_info)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        jobCode,
        Number(b.customer_id),
        cust.company_name || cust.full_name,
        String(b.title).trim(),
        String(b.category || 'Tasarım, Baskı ve Uygulama'),
        String(b.planned_delivery_date || ''),
        String(b.status || 'Yeni İş'),
        String(b.description || ''),
        String(b.notes || ''),
        Number(b.total_amount || 0),
        Number(b.paid_amount || 0),
        Number(b.expenses_total || 0),
        String(b.delivery_info || '')
      );
    audit(req.authUser!.username, 'CREATE_JOB', 'jobs', String(info.lastInsertRowid), jobCode);
    res.status(201).json({ id: Number(info.lastInsertRowid), job_code: jobCode });
  });

  router.patch('/jobs/:id', (req, res) => {
    const id = Number(req.params.id);
    const b = req.body || {};
    const db = getDb();
    const completedDate = ['Tamamlandı', 'Teslim Edildi'].includes(String(b.status))
      ? new Date().toISOString().slice(0, 10)
      : '';
    db.prepare(`
      UPDATE jobs SET
        status = COALESCE(?, status),
        notes = COALESCE(?, notes),
        total_amount = COALESCE(?, total_amount),
        paid_amount = COALESCE(?, paid_amount),
        expenses_total = COALESCE(?, expenses_total),
        delivery_info = COALESCE(?, delivery_info),
        completed_date = CASE WHEN ? != '' THEN ? ELSE completed_date END
      WHERE id = ?
    `).run(
      b.status ?? null,
      b.notes ?? null,
      b.total_amount !== undefined ? Number(b.total_amount) : null,
      b.paid_amount !== undefined ? Number(b.paid_amount) : null,
      b.expenses_total !== undefined ? Number(b.expenses_total) : null,
      b.delivery_info ?? null,
      completedDate,
      completedDate,
      id
    );
    audit(req.authUser!.username, 'UPDATE_JOB', 'jobs', String(id), `Durum: ${b.status || 'güncellendi'}`);
    res.json({ success: true });
  });

  // 7. Pre-Accounting: Sales, Collections, Reversals, Expenses, Cash/Bank, Reports
  router.get('/accounting/overview', (_req, res) => {
    const db = getDb();
    const sales = db.prepare('SELECT * FROM sales ORDER BY id DESC').all() as Array<{
      id: number; total_amount: number; status: string;
    }>;
    const collections = db.prepare('SELECT * FROM collections ORDER BY id DESC').all() as Array<{
      id: number; amount: number; status: string;
    }>;
    const expenses = db.prepare('SELECT * FROM expenses ORDER BY id DESC').all() as Array<{
      id: number; amount: number; status: string;
    }>;
    const accounts = db.prepare('SELECT * FROM cash_bank_accounts ORDER BY id ASC').all();
    const transactions = db.prepare('SELECT * FROM account_transactions ORDER BY id DESC LIMIT 40').all();

    const summary = calculateProfitLossSummary(
      sales.filter((s) => s.status === 'active').map((s) => s.total_amount),
      collections.filter((c) => c.status === 'active').map((c) => c.amount),
      expenses.filter((e) => e.status === 'active').map((e) => e.amount)
    );

    res.json({ sales, collections, expenses, accounts, transactions, summary });
  });

  router.post('/sales', (req, res) => {
    const b = req.body || {};
    if (!b.customer_name || Number(b.total_amount) <= 0) {
      res.status(400).json({ error: 'Müşteri adı ve geçerli satış tutarı zorunludur.' });
      return;
    }
    const db = getDb();
    const saleCode = `SAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const total = roundMoney(Number(b.total_amount));
    const vatRate = Number(b.vat_rate ?? 20);
    const subtotal = roundMoney(total / (1 + vatRate / 100));
    const vatTotal = roundMoney(total - subtotal);
    const paid = roundMoney(Math.min(total, Math.max(0, Number(b.paid_amount || 0))));

    const info = db
      .prepare(`
        INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, job_id, sale_date, items_json, subtotal, vat_total, discount_total, total_amount, paid_amount, payment_method, description, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `)
      .run(
        saleCode,
        String(b.sale_type || 'manual'),
        b.customer_id ? Number(b.customer_id) : null,
        String(b.customer_name).trim(),
        b.job_id ? Number(b.job_id) : null,
        String(b.sale_date || new Date().toISOString().slice(0, 10)),
        JSON.stringify(b.items || [{ name: String(b.description || 'Satış'), qty: 1, unitPrice: subtotal }]),
        subtotal,
        vatTotal,
        Number(b.discount_total || 0),
        total,
        paid,
        String(b.payment_method || 'bank_transfer'),
        String(b.description || '')
      );

    if (paid > 0) {
      const accountId = Number(b.account_id || (b.payment_method === 'cash' ? 1 : 2));
      const colCode = `TAH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      db.prepare(`
        INSERT INTO collections (collection_code, customer_id, sale_id, job_id, amount, method, account_id, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `).run(colCode, b.customer_id ? Number(b.customer_id) : null, Number(info.lastInsertRowid), b.job_id ? Number(b.job_id) : null, paid, String(b.payment_method || 'cash'), accountId, `${saleCode} peşin tahsilat`);
      db.prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?').run(paid, accountId);
      db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)').run(
        accountId, 'inflow', paid, 'sale', Number(info.lastInsertRowid), `${saleCode} tahsilatı`
      );
    }

    audit(req.authUser!.username, 'CREATE_SALE', 'sales', String(info.lastInsertRowid), `${saleCode} (${total} TL)`);
    res.status(201).json({ id: Number(info.lastInsertRowid), sale_code: saleCode });
  });

  // Accounting reversal (instead of destructive delete)
  router.post('/sales/:id/reverse', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id) as { sale_code: string; status: string } | undefined;
    if (!sale || sale.status === 'reversed') {
      res.status(400).json({ error: 'Satış kaydı bulunamadı veya zaten ters kayıt yapılmış.' });
      return;
    }
    db.prepare("UPDATE sales SET status = 'reversed' WHERE id = ?").run(id);
    audit(req.authUser!.username, 'REVERSE_SALE', 'sales', String(id), `${sale.sale_code} iptal/ters kayıt`);
    res.json({ success: true });
  });

  router.post('/collections', (req, res) => {
    const b = req.body || {};
    const amount = roundMoney(Number(b.amount || 0));
    if (amount <= 0) {
      res.status(400).json({ error: 'Tahsilat tutarı sıfırdan büyük olmalıdır.' });
      return;
    }
    const db = getDb();
    const accountId = Number(b.account_id || (b.method === 'cash' ? 1 : 2));
    const colCode = `TAH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const info = db
      .prepare(`
        INSERT INTO collections (collection_code, customer_id, sale_id, job_id, amount, method, account_id, collection_date, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `)
      .run(
        colCode,
        b.customer_id ? Number(b.customer_id) : null,
        b.sale_id ? Number(b.sale_id) : null,
        b.job_id ? Number(b.job_id) : null,
        amount,
        String(b.method || 'cash'),
        accountId,
        String(b.collection_date || new Date().toISOString().slice(0, 10)),
        String(b.notes || '')
      );

    db.prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?').run(amount, accountId);
    db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)').run(
      accountId, 'inflow', amount, 'collection', Number(info.lastInsertRowid), `${colCode} tahsilat`
    );
    if (b.job_id) {
      db.prepare('UPDATE jobs SET paid_amount = paid_amount + ? WHERE id = ?').run(amount, Number(b.job_id));
    }
    if (b.sale_id) {
      db.prepare('UPDATE sales SET paid_amount = MIN(total_amount, paid_amount + ?) WHERE id = ?').run(amount, Number(b.sale_id));
    }

    audit(req.authUser!.username, 'CREATE_COLLECTION', 'collections', String(info.lastInsertRowid), `${colCode} (${amount} TL)`);
    res.status(201).json({ id: Number(info.lastInsertRowid), collection_code: colCode });
  });

  router.post('/collections/:id/reverse', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const col = db.prepare('SELECT * FROM collections WHERE id = ?').get(id) as
      | { collection_code: string; amount: number; account_id: number; job_id: number | null; sale_id: number | null; status: string }
      | undefined;
    if (!col || col.status === 'reversed') {
      res.status(400).json({ error: 'Tahsilat kaydı bulunamadı veya zaten ters kayıt yapılmış.' });
      return;
    }
    db.prepare("UPDATE collections SET status = 'reversed' WHERE id = ?").run(id);
    db.prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?').run(col.amount, col.account_id);
    db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)').run(
      col.account_id, 'reversal', col.amount, 'collection', id, `${col.collection_code} ters kayıt iadesi`
    );
    if (col.job_id) {
      db.prepare('UPDATE jobs SET paid_amount = MAX(0, paid_amount - ?) WHERE id = ?').run(col.amount, col.job_id);
    }
    if (col.sale_id) {
      db.prepare('UPDATE sales SET paid_amount = MAX(0, paid_amount - ?) WHERE id = ?').run(col.amount, col.sale_id);
    }
    audit(req.authUser!.username, 'REVERSE_COLLECTION', 'collections', String(id), `${col.collection_code} ters kayıt`);
    res.json({ success: true });
  });

  router.post('/expenses', (req, res) => {
    const b = req.body || {};
    const amount = roundMoney(Number(b.amount || 0));
    if (!b.title || amount <= 0) {
      res.status(400).json({ error: 'Gider adı ve geçerli tutar zorunludur.' });
      return;
    }
    const db = getDb();
    const accountId = Number(b.account_id || (b.payment_method === 'cash' ? 1 : 2));
    const expCode = `GID-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const info = db
      .prepare(`
        INSERT INTO expenses (expense_code, title, category, expense_date, amount, vat_amount, payment_method, account_id, description, job_id, customer_id, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `)
      .run(
        expCode,
        String(b.title).trim(),
        String(b.category || 'Genel Gider'),
        String(b.expense_date || new Date().toISOString().slice(0, 10)),
        amount,
        roundMoney(Number(b.vat_amount || 0)),
        String(b.payment_method || 'cash'),
        accountId,
        String(b.description || ''),
        b.job_id ? Number(b.job_id) : null,
        b.customer_id ? Number(b.customer_id) : null
      );

    db.prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?').run(amount, accountId);
    db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)').run(
      accountId, 'outflow', amount, 'expense', Number(info.lastInsertRowid), `${expCode} — ${b.title}`
    );
    if (b.job_id) {
      db.prepare('UPDATE jobs SET expenses_total = expenses_total + ? WHERE id = ?').run(amount, Number(b.job_id));
    }

    audit(req.authUser!.username, 'CREATE_EXPENSE', 'expenses', String(info.lastInsertRowid), `${expCode} (${amount} TL)`);
    res.status(201).json({ id: Number(info.lastInsertRowid), expense_code: expCode });
  });

  router.post('/accounts/transfer', (req, res) => {
    const { fromAccountId, toAccountId, amount, description } = req.body || {};
    const amt = roundMoney(Number(amount || 0));
    if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || amt <= 0) {
      res.status(400).json({ error: 'Farklı iki hesap ve geçerli transfer tutarı seçiniz.' });
      return;
    }
    const db = getDb();
    db.prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?').run(amt, Number(fromAccountId));
    db.prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?').run(amt, Number(toAccountId));
    db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, description) VALUES (?, ?, ?, ?, ?)').run(
      Number(fromAccountId), 'transfer_out', amt, 'transfer', String(description || 'Hesaplar arası transfer')
    );
    db.prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, description) VALUES (?, ?, ?, ?, ?)').run(
      Number(toAccountId), 'transfer_in', amt, 'transfer', String(description || 'Hesaplar arası transfer')
    );
    audit(req.authUser!.username, 'ACCOUNT_TRANSFER', 'cash_bank_accounts', `${fromAccountId}->${toAccountId}`, `${amt} TL`);
    res.json({ success: true });
  });

  // 8. CMS Pages & Legislation
  router.get('/pages', (_req, res) => {
    const db = getDb();
    res.json({ pages: db.prepare('SELECT * FROM cms_pages ORDER BY sort_order ASC, id ASC').all() });
  });

  router.post('/pages', (req, res) => {
    const b = req.body || {};
    if (!b.title || !b.content) {
      res.status(400).json({ error: 'Sayfa başlığı ve içeriği zorunludur.' });
      return;
    }
    const db = getDb();
    const slug = sanitizeSlug(String(b.slug || b.title)) || `sayfa-${Date.now()}`;
    const info = db
      .prepare(`
        INSERT INTO cms_pages (title, slug, menu_label, show_in_menu, sort_order, section_type, summary, content, seo_title, seo_description, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        String(b.title).trim(),
        slug,
        String(b.menu_label || b.title).trim(),
        b.show_in_menu ? 1 : 0,
        Number(b.sort_order || 99),
        String(b.section_type || 'corporate'),
        String(b.summary || ''),
        String(b.content),
        String(b.seo_title || `${b.title} | ULC İş Güvenliği`),
        String(b.seo_description || ''),
        b.is_active === 0 ? 0 : 1
      );
    audit(req.authUser!.username, 'CREATE_PAGE', 'cms_pages', String(info.lastInsertRowid), String(b.title));
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.put('/pages/:id', (req, res) => {
    const id = Number(req.params.id);
    const b = req.body || {};
    const db = getDb();
    db.prepare(`
      UPDATE cms_pages SET
        title = ?, menu_label = ?, show_in_menu = ?, sort_order = ?, summary = ?, content = ?,
        seo_title = ?, seo_description = ?, is_active = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      String(b.title || '').trim(),
      String(b.menu_label || b.title || '').trim(),
      b.show_in_menu ? 1 : 0,
      Number(b.sort_order || 0),
      String(b.summary || ''),
      String(b.content || ''),
      String(b.seo_title || ''),
      String(b.seo_description || ''),
      b.is_active ? 1 : 0,
      id
    );
    audit(req.authUser!.username, 'UPDATE_PAGE', 'cms_pages', String(id), String(b.title));
    res.json({ success: true });
  });

  router.delete('/pages/:id', (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    db.prepare('DELETE FROM cms_pages WHERE id = ?').run(id);
    audit(req.authUser!.username, 'DELETE_PAGE', 'cms_pages', String(id), 'Sayfa silindi');
    res.json({ success: true });
  });

  // 9. Settings, Gateways, Notifications, Logo Upload, Users
  router.get('/settings', (_req, res) => {
    const db = getDb();
    const rows = db.prepare('SELECT key_name, value_json FROM settings').all() as Array<{ key_name: string; value_json: string }>;
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key_name] = JSON.parse(r.value_json);
    }
    const templates = db.prepare('SELECT * FROM notification_templates ORDER BY channel, id').all();
    const logs = db.prepare('SELECT * FROM notification_logs ORDER BY id DESC LIMIT 30').all();
    const users = db.prepare('SELECT id, username, email, full_name, role, is_active, created_at FROM users ORDER BY id ASC').all();
    const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40').all();
    res.json({ settings: map, templates, logs, users, auditLogs });
  });

  router.put('/settings/:key', (req, res) => {
    const key = String(req.params.key || '').trim();
    const allowed = ['site', 'seo', 'payment', 'sms', 'smtp', 'cargo', 'jobStatuses'];
    if (!allowed.includes(key)) {
      res.status(400).json({ error: 'Geçersiz ayar anahtarı.' });
      return;
    }
    const db = getDb();
    db.prepare("INSERT INTO settings (key_name, value_json, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key_name) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')").run(
      key,
      JSON.stringify(req.body || {})
    );
    audit(req.authUser!.username, 'UPDATE_SETTING', 'settings', key, `${key} ayarları güncellendi`);
    res.json({ success: true });
  });

  router.post('/settings/upload-logo', (req, res) => {
    const { filename, dataBase64 } = req.body || {};
    if (typeof filename !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Dosya adı ve içeriği zorunludur.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext)) {
      res.status(400).json({ error: 'Yalnızca PNG, JPG, WEBP veya SVG logo dosyaları yüklenebilir.' });
      return;
    }
    const cleanB64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Logo dosyası 2 MB sınırını aşamaz.' });
      return;
    }
    const uploadDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const safeName = `logo_${Date.now()}${ext}`;
    const target = resolveSafeUploadPath(uploadDir, safeName);
    if (!target) {
      res.status(400).json({ error: 'Geçersiz dosya yolu.' });
      return;
    }
    fs.writeFileSync(target, buffer);

    const logoUrl = `/uploads/${safeName}`;
    const db = getDb();
    const row = db.prepare('SELECT value_json FROM settings WHERE key_name = ?').get('site') as { value_json: string } | undefined;
    const site = row ? JSON.parse(row.value_json) : {};
    site.logoUrl = logoUrl;
    db.prepare("UPDATE settings SET value_json = ?, updated_at = datetime('now') WHERE key_name = 'site'").run(JSON.stringify(site));
    audit(req.authUser!.username, 'UPLOAD_LOGO', 'settings', 'site', logoUrl);
    res.json({ logoUrl });
  });

  router.post('/notifications/test', (req, res) => {
    const { channel, recipient, message } = req.body || {};
    if (!recipient || !['sms', 'email'].includes(channel)) {
      res.status(400).json({ error: 'Kanal (sms/email) ve alıcı zorunludur.' });
      return;
    }
    const db = getDb();
    db.prepare('INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)').run(
      channel,
      String(recipient).trim(),
      `${channel}_manual_test`,
      channel === 'email' ? 'ULC İş Güvenliği SMTP Test E-postası' : '',
      String(message || 'ULC İş Güvenliği bildirim altyapısı test kaydıdır.'),
      'logged_test'
    );
    audit(req.authUser!.username, 'TEST_NOTIFICATION', 'notification_logs', channel, String(recipient));
    res.json({
      success: true,
      note: `${channel.toUpperCase()} test kaydı loglandı. Canlı gönderim için geçerli sağlayıcı API/SMTP bilgileri aktif olmalıdır.`,
    });
  });

  router.put('/templates/:id', (req, res) => {
    const id = Number(req.params.id);
    const { subject, body } = req.body || {};
    const db = getDb();
    db.prepare('UPDATE notification_templates SET subject = ?, body = ? WHERE id = ?').run(String(subject || ''), String(body || ''), id);
    res.json({ success: true });
  });

  router.post('/users', (req, res) => {
    const { username, email, fullName, password, role } = req.body || {};
    if (!username || !email || !fullName || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Kullanıcı adı, e-posta, ad soyad ve en az 8 karakterli şifre zorunludur.' });
      return;
    }
    const db = getDb();
    const allowedRole = ['admin', 'staff'].includes(role) ? role : 'staff';
    const info = db
      .prepare('INSERT INTO users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)')
      .run(String(username).trim().toLowerCase(), String(email).trim().toLowerCase(), String(fullName).trim(), hashPassword(String(password)), allowedRole);
    audit(req.authUser!.username, 'CREATE_STAFF_USER', 'users', String(info.lastInsertRowid), String(username));
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  // 10. SQL Backup Export & Safe Import
  router.get('/backup/export', (req, res) => {
    const db = getDb();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all() as Array<{ name: string }>;

    const lines: string[] = [
      '-- ULC IS GUVENLIGI DATABASE BACKUP',
      `-- Exported at: ${new Date().toISOString()}`,
      'BEGIN TRANSACTION;',
    ];

    for (const { name } of tables) {
      const rows = db.prepare(`SELECT * FROM "${name}"`).all() as Array<Record<string, unknown>>;
      lines.push(`-- Table: ${name} (${rows.length} rows)`);
      for (const row of rows) {
        const cols = Object.keys(row);
        const vals = cols.map((c) => {
          const v = row[c];
          if (v === null || v === undefined) return 'NULL';
          if (typeof v === 'number') return String(v);
          return `'${String(v).replace(/'/g, "''")}'`;
        });
        lines.push(`INSERT OR REPLACE INTO "${name}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${vals.join(', ')});`);
      }
    }
    lines.push('COMMIT;');

    audit(req.authUser!.username, 'EXPORT_BACKUP', 'database', 'all', `${tables.length} tablo dışa aktarıldı`);
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ulc_yedek_${new Date().toISOString().slice(0, 10)}.sql"`);
    res.send(lines.join('\n'));
  });

  router.post('/backup/import', (req, res) => {
    const { sqlContent } = req.body || {};
    const validation = validateSqlImportContent(String(sqlContent || ''));
    if (!validation.valid) {
      res.status(400).json({ error: validation.reason });
      return;
    }

    const db = getDb();
    // Create automatic safety backup file on disk before restore
    const backupDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const preRestorePath = path.join(backupDir, `pre_restore_${Date.now()}.db`);
    fs.copyFileSync(path.join(backupDir, 'ulc.db'), preRestorePath);

    try {
      db.exec(String(sqlContent));
      audit(req.authUser!.username, 'IMPORT_BACKUP', 'database', 'restore', `Geri yükleme tamamlandı (Önceki yedek: ${path.basename(preRestorePath)})`);
      res.json({ success: true, preRestoreBackup: path.basename(preRestorePath) });
    } catch (err) {
      res.status(400).json({ error: `SQL geri yükleme hatası: ${err instanceof Error ? err.message : String(err)}` });
    }
  });

  return router;
}
