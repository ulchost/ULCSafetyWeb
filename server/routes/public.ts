import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../core/db';
import { checkRateLimit } from '../core/security';
import {
  calculateOrderTotals,
  generateSecureOrderCode,
  generateTrackingToken,
} from '../utils/accounting';
import { extractBearer, requireAuth } from './auth';

function getSettingJson<T>(key: string, fallback: T): T {
  const db = getDb();
  const row = db.prepare('SELECT value_json FROM settings WHERE key_name = ?').get(key) as { value_json: string } | undefined;
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return fallback;
  }
}

function logNotification(channel: 'sms' | 'email', recipient: string, templateKey: string, subject: string, body: string): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(channel, recipient, templateKey, subject, body, 'logged_simulation');
}

export function createPublicRouter(): Router {
  const router = Router();

  router.get('/bootstrap', (_req, res) => {
    const db = getDb();
    const site = getSettingJson('site', {});
    const seo = getSettingJson('seo', {});
    const cargo = getSettingJson('cargo', { flatRate: 95, freeThreshold: 2500, companies: [] });
    const paymentRaw = getSettingJson<Record<string, unknown>>('payment', {});

    // Never expose secret API keys to public clients
    const publicPayment = {
      bankTransferEnabled: Boolean(paymentRaw.bankTransferEnabled),
      bankAccounts: Array.isArray(paymentRaw.bankAccounts) ? paymentRaw.bankAccounts : [],
      creditCardEnabled: Boolean(paymentRaw.creditCardEnabled),
      creditCardProvider: paymentRaw.creditCardProvider || 'iyzico',
      creditCardMode: paymentRaw.creditCardMode || 'test',
      cardNote: paymentRaw.cardNote || '',
      alternativeMethods: Array.isArray(paymentRaw.alternativeMethods) ? paymentRaw.alternativeMethods : [],
    };

    const pages = db
      .prepare('SELECT id, title, slug, menu_label, show_in_menu, sort_order, section_type, summary, content, seo_title, seo_description FROM cms_pages WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
      .all();

    const legislation = db
      .prepare('SELECT * FROM legislation_articles ORDER BY sort_order ASC, id ASC')
      .all();

    const categories = db
      .prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
      .all();

    const products = db
      .prepare(`
        SELECT p.*, c.name AS category_name, c.slug AS category_slug
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = 1
        ORDER BY p.is_featured DESC, p.sort_order ASC, p.id DESC
      `)
      .all();

    res.json({
      site,
      seo,
      cargo,
      payment: publicPayment,
      pages,
      legislation,
      categories,
      products,
    });
  });

  router.post('/quotes', (req, res) => {
    const {
      fullName,
      companyName,
      phone,
      email,
      serviceType,
      productInterest,
      description,
      attachmentName,
      contactPreference,
    } = req.body || {};

    if (
      typeof fullName !== 'string' || fullName.trim().length < 2 ||
      typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10 ||
      typeof serviceType !== 'string' || !serviceType.trim() ||
      typeof description !== 'string' || description.trim().length < 10
    ) {
      res.status(400).json({ error: 'Ad soyad, geçerli telefon, hizmet türü ve en az 10 karakterli talep açıklaması gereklidir.' });
      return;
    }

    const db = getDb();
    const quoteCode = `TKL-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    db.prepare(`
      INSERT INTO quotes (quote_code, full_name, company_name, phone, email, service_type, product_interest, description, attachment_name, contact_preference, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')
    `).run(
      quoteCode,
      fullName.trim(),
      String(companyName || '').trim(),
      phone.trim(),
      String(email || '').trim(),
      serviceType.trim(),
      String(productInterest || '').trim(),
      description.trim(),
      String(attachmentName || '').trim(),
      String(contactPreference || 'Telefon').trim()
    );

    if (email) {
      logNotification(
        'email',
        String(email),
        'email_quote_received',
        `ULC İş Güvenliği Teklif Talebiniz (${quoteCode})`,
        `${fullName.trim()}, ${quoteCode} numaralı teklif talebiniz alınmıştır.`
      );
    }

    res.status(201).json({
      quoteCode,
      message: 'Teklif talebiniz kaydedildi. Ekibimiz en kısa sürede sizinle iletişime geçecektir.',
    });
  });

  router.post('/orders', (req, res) => {
    const user = extractBearer(req);
    const {
      fullName,
      companyName,
      phone,
      email,
      address,
      city,
      district,
      taxOffice,
      taxNo,
      orderNote,
      paymentMethod,
      items,
      testCardAccepted,
    } = req.body || {};

    if (
      typeof fullName !== 'string' || fullName.trim().length < 2 ||
      typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10 ||
      typeof email !== 'string' || !email.includes('@') ||
      typeof address !== 'string' || address.trim().length < 5 ||
      typeof city !== 'string' || !city.trim() ||
      typeof district !== 'string' || !district.trim() ||
      !Array.isArray(items) || items.length === 0
    ) {
      res.status(400).json({ error: 'Teslimat bilgileri, geçerli telefon/e-posta ve en az 1 ürün zorunludur.' });
      return;
    }

    const db = getDb();
    const resolvedItems: Array<{
      productId: number;
      name: string;
      sku: string;
      option: string;
      unitPrice: number;
      vatRate: number;
      quantity: number;
    }> = [];

    for (const item of items) {
      const pid = Number(item?.productId);
      const qty = Math.max(1, Math.floor(Number(item?.quantity) || 1));
      const prod = db
        .prepare('SELECT id, name, sku, price, discount_price, vat_rate, stock_qty, track_stock, is_active FROM products WHERE id = ?')
        .get(pid) as
        | { id: number; name: string; sku: string; price: number; discount_price: number | null; vat_rate: number; stock_qty: number; track_stock: number; is_active: number }
        | undefined;
      if (!prod || !prod.is_active) {
        res.status(400).json({ error: 'Sepetteki ürünlerden biri artık satışta değil.' });
        return;
      }
      if (prod.track_stock && prod.stock_qty < qty) {
        res.status(400).json({ error: `${prod.name} için yeterli stok bulunmuyor (Mevcut: ${prod.stock_qty}).` });
        return;
      }
      const effectivePrice = prod.discount_price !== null && prod.discount_price > 0 ? prod.discount_price : prod.price;
      resolvedItems.push({
        productId: prod.id,
        name: prod.name,
        sku: prod.sku,
        option: String(item?.option || '').trim(),
        unitPrice: effectivePrice,
        vatRate: prod.vat_rate,
        quantity: qty,
      });
    }

    const cargoCfg = getSettingJson<{ flatRate: number; freeThreshold: number }>('cargo', {
      flatRate: 95,
      freeThreshold: 2500,
    });
    const totals = calculateOrderTotals(resolvedItems, cargoCfg, 0);

    const allowedMethod = ['bank_transfer', 'credit_card', 'alternative'].includes(paymentMethod)
      ? paymentMethod
      : 'bank_transfer';

    const paymentCfg = getSettingJson<{ creditCardMode?: string }>('payment', {});
    const isCardTestPaid = allowedMethod === 'credit_card' && paymentCfg.creditCardMode === 'test' && Boolean(testCardAccepted);

    const orderCode = generateSecureOrderCode('ULC');
    const trackingToken = generateTrackingToken();
    const paymentStatus = isCardTestPaid ? 'paid' : 'pending';
    const orderStatus = isCardTestPaid ? 'preparing' : 'pending_payment';

    // Link or create CRM customer entry
    let customerRow = db
      .prepare("SELECT id FROM customers WHERE phone = ? OR (email != '' AND lower(email) = ?) LIMIT 1")
      .get(phone.trim(), email.trim().toLowerCase()) as { id: number } | undefined;
    if (!customerRow) {
      const custCode = `MUS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const cInfo = db
        .prepare(
          'INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          custCode,
          companyName ? 'corporate' : 'individual',
          fullName.trim(),
          String(companyName || '').trim(),
          phone.trim(),
          email.trim().toLowerCase(),
          address.trim(),
          city.trim(),
          district.trim(),
          String(taxOffice || '').trim(),
          String(taxNo || '').trim(),
          user ? user.id : null
        );
      customerRow = { id: Number(cInfo.lastInsertRowid) };
    }

    const orderInfo = db
      .prepare(`
        INSERT INTO orders (
          order_code, tracking_token, customer_id, user_id, is_guest, full_name, company_name,
          phone, email, address, city, district, tax_office, tax_no, order_note, items_json,
          subtotal, vat_total, shipping_cost, discount_total, grand_total, payment_method,
          payment_status, order_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        orderCode,
        trackingToken,
        customerRow.id,
        user ? user.id : null,
        user ? 0 : 1,
        fullName.trim(),
        String(companyName || '').trim(),
        phone.trim(),
        email.trim().toLowerCase(),
        address.trim(),
        city.trim(),
        district.trim(),
        String(taxOffice || '').trim(),
        String(taxNo || '').trim(),
        String(orderNote || '').trim(),
        JSON.stringify(resolvedItems),
        totals.subtotal,
        totals.vatTotal,
        totals.shippingCost,
        totals.discountTotal,
        totals.grandTotal,
        allowedMethod,
        paymentStatus,
        orderStatus
      );

    // Decrement stock safely
    const decStock = db.prepare('UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ? AND track_stock = 1');
    for (const ri of resolvedItems) {
      decStock.run(ri.quantity, ri.productId);
    }

    // Create linked pre-accounting sale record
    const saleCode = `SAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    db.prepare(`
      INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, order_id, items_json, subtotal, vat_total, discount_total, total_amount, paid_amount, payment_method, description, status)
      VALUES (?, 'product', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `).run(
      saleCode,
      customerRow.id,
      String(companyName || fullName).trim(),
      Number(orderInfo.lastInsertRowid),
      JSON.stringify(resolvedItems),
      totals.subtotal,
      totals.vatTotal,
      totals.discountTotal,
      totals.grandTotal,
      isCardTestPaid ? totals.grandTotal : 0,
      allowedMethod,
      `ULCStore siparişi: ${orderCode}`
    );

    logNotification(
      'sms',
      phone.trim(),
      'sms_order_created',
      '',
      `Sayin ${fullName.trim()}, ${orderCode} nolu siparisiniz alindi. Takip kodu: ${trackingToken}`
    );
    logNotification(
      'email',
      email.trim().toLowerCase(),
      'email_order_created',
      `ULCStore Siparişiniz Alındı (${orderCode})`,
      `Sipariş Kodu: ${orderCode} | Güvenli Takip Anahtarı: ${trackingToken} | Tutar: ${totals.grandTotal} TL`
    );

    res.status(201).json({
      orderCode,
      trackingToken,
      grandTotal: totals.grandTotal,
      subtotal: totals.subtotal,
      vatTotal: totals.vatTotal,
      shippingCost: totals.shippingCost,
      paymentMethod: allowedMethod,
      paymentStatus,
      orderStatus,
    });
  });

  router.post('/orders/track', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`track:${ip}`, 20, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Çok fazla sorgulama yapıldı. Lütfen biraz bekleyin.' });
      return;
    }

    const { orderCode, verifier } = req.body || {};
    if (typeof orderCode !== 'string' || typeof verifier !== 'string' || !orderCode.trim() || !verifier.trim()) {
      res.status(400).json({ error: 'Sipariş kodu ve doğrulayıcı (takip anahtarı, telefon son 4 hane veya e-posta) gereklidir.' });
      return;
    }

    const db = getDb();
    const order = db
      .prepare('SELECT * FROM orders WHERE upper(order_code) = ? LIMIT 1')
      .get(orderCode.trim().toUpperCase()) as Record<string, unknown> | undefined;

    if (!order) {
      res.status(404).json({ error: 'Sipariş bulunamadı veya doğrulama bilgileri eşleşmedi.' });
      return;
    }

    const cleanVer = verifier.trim().toLowerCase();
    const tokenMatch = String(order.tracking_token || '').toLowerCase() === cleanVer;
    const emailMatch = String(order.email || '').toLowerCase() === cleanVer;
    const phoneDigits = String(order.phone || '').replace(/\D/g, '');
    const verDigits = cleanVer.replace(/\D/g, '');
    const phoneMatch = verDigits.length >= 4 && (phoneDigits === verDigits || phoneDigits.endsWith(verDigits));

    if (!tokenMatch && !emailMatch && !phoneMatch) {
      res.status(404).json({ error: 'Sipariş bulunamadı veya doğrulama bilgileri eşleşmedi.' });
      return;
    }

    res.json({
      order: {
        order_code: order.order_code,
        full_name: order.full_name,
        company_name: order.company_name,
        city: order.city,
        district: order.district,
        items: JSON.parse(String(order.items_json || '[]')),
        subtotal: order.subtotal,
        vat_total: order.vat_total,
        shipping_cost: order.shipping_cost,
        grand_total: order.grand_total,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        order_status: order.order_status,
        cargo_company: order.cargo_company,
        cargo_tracking_no: order.cargo_tracking_no,
        cargo_tracking_url: order.cargo_tracking_url,
        created_at: order.created_at,
        updated_at: order.updated_at,
      },
    });
  });

  router.get('/member/orders', requireAuth, (req, res) => {
    const db = getDb();
    const orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? OR lower(email) = ? ORDER BY id DESC')
      .all(req.authUser!.id, req.authUser!.email.toLowerCase());
    res.json({ orders });
  });

  router.put('/member/profile', requireAuth, (req, res) => {
    if (req.authUser!.id === 0) {
      res.status(400).json({ error: 'Sistem hesabı bu ekrandan düzenlenemez.' });
      return;
    }
    const { fullName, phone, companyName, taxOffice, taxNo } = req.body || {};
    const db = getDb();
    db.prepare('UPDATE users SET full_name = ?, phone = ?, company_name = ?, tax_office = ?, tax_no = ? WHERE id = ?').run(
      String(fullName || req.authUser!.fullName).trim(),
      String(phone || '').trim(),
      String(companyName || '').trim(),
      String(taxOffice || '').trim(),
      String(taxNo || '').trim(),
      req.authUser!.id
    );
    res.json({ success: true });
  });

  router.post('/member/addresses', requireAuth, (req, res) => {
    const { label, fullName, phone, address, city, district } = req.body || {};
    if (!label || !fullName || !phone || !address || !city || !district) {
      res.status(400).json({ error: 'Tüm adres alanlarını doldurunuz.' });
      return;
    }
    const db = getDb();
    db.prepare(
      'INSERT INTO customer_addresses (user_id, label, full_name, phone, address, city, district) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(req.authUser!.id, label.trim(), fullName.trim(), phone.trim(), address.trim(), city.trim(), district.trim());
    res.status(201).json({ success: true });
  });

  return router;
}
