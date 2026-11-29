<?php
declare(strict_types=1);

$configPath = __DIR__ . '/../config/config.php';
if (!file_exists($configPath)) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Sistem henüz kurulmamış. Lütfen /install.php adresini çalıştırın.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$config = require $configPath;
date_default_timezone_set($config['app']['timezone'] ?? 'Europe/Istanbul');

require_once __DIR__ . '/../core/Database.php';
require_once __DIR__ . '/../core/Security.php';
require_once __DIR__ . '/../core/Auth.php';
require_once __DIR__ . '/../core/Helpers.php';
require_once __DIR__ . '/../modules/store/StoreModule.php';
require_once __DIR__ . '/../modules/orders/OrderModule.php';
require_once __DIR__ . '/../modules/accounting/AccountingModule.php';
require_once __DIR__ . '/../modules/notifications/NotificationModule.php';
require_once __DIR__ . '/../modules/payments/PaymentModule.php';
require_once __DIR__ . '/../modules/backup/BackupModule.php';
require_once __DIR__ . '/../modules/admin/AdminApiHandler.php';

use ULC\Core\Auth;
use ULC\Core\Database;
use ULC\Core\Helpers;
use ULC\Core\Security;
use ULC\Modules\Admin\AdminApiHandler;
use ULC\Modules\Notifications\NotificationModule;
use ULC\Modules\Orders\OrderModule;
use ULC\Modules\Payments\PaymentModule;
use ULC\Modules\Store\StoreModule;

$db = Database::connect($config['db']);
$secret = (string)($config['app']['session_secret'] ?? '');

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api#', '', $uri) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($path === '/bootstrap' && $method === 'GET') {
    $rows = $db->query('SELECT key_name, value_json FROM settings')->fetchAll();
    $settings = [];
    foreach ($rows as $r) {
        $settings[$r['key_name']] = json_decode((string)$r['value_json'], true);
    }
    $pages = $db->query('SELECT * FROM cms_pages WHERE is_active = 1 ORDER BY sort_order ASC')->fetchAll();
    $legislation = $db->query('SELECT * FROM legislation_articles ORDER BY sort_order ASC')->fetchAll();

    Helpers::jsonResponse([
        'site' => $settings['site'] ?? [],
        'seo' => $settings['seo'] ?? [],
        'cargo' => $settings['cargo'] ?? ['flatRate' => 95, 'freeThreshold' => 2500, 'companies' => []],
        'payment' => PaymentModule::sanitizePublicConfig($settings['payment'] ?? []),
        'pages' => $pages,
        'legislation' => $legislation,
        'categories' => StoreModule::getActiveCategories($db),
        'products' => StoreModule::getActiveProducts($db),
    ]);
}

if ($path === '/auth/admin-status' && $method === 'GET') {
    $hasAdmin = (bool)$db->query("SELECT id FROM users WHERE role IN ('super_admin','admin') AND is_active = 1 LIMIT 1")->fetch();
    Helpers::jsonResponse(['needsSetup' => !$hasAdmin, 'envOverrideActive' => false]);
}

if ($path === '/auth/admin-claim' && $method === 'POST') {
    $hasAdmin = (bool)$db->query("SELECT id FROM users WHERE role IN ('super_admin','admin') LIMIT 1")->fetch();
    if ($hasAdmin) {
        Helpers::jsonResponse(['error' => 'İlk yönetici kurulumu zaten tamamlanmış.'], 409);
    }
    $b = Helpers::readJsonBody();
    $username = strtolower(trim((string)($b['username'] ?? '')));
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $fullName = trim((string)($b['fullName'] ?? ''));
    $pw = (string)($b['password'] ?? '');
    if (strlen($username) < 3 || !str_contains($email, '@') || strlen($fullName) < 2 || strlen($pw) < 8) {
        Helpers::jsonResponse(['error' => 'Geçerli kullanıcı adı, e-posta, ad soyad ve en az 8 karakterli parola giriniz.'], 400);
    }
    $db->prepare('INSERT INTO users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)')
        ->execute([$username, $email, $fullName, Security::hashPassword($pw), 'super_admin']);
    $id = (int)$db->lastInsertId();
    $user = ['id' => $id, 'username' => $username, 'email' => $email, 'fullName' => $fullName, 'role' => 'super_admin'];
    Helpers::jsonResponse(['token' => Security::signToken($user, $secret), 'user' => $user], 201);
}

if ($path === '/auth/login' && $method === 'POST') {
    $body = Helpers::readJsonBody();
    $id = strtolower(trim((string)($body['identifier'] ?? '')));
    $pw = (string)($body['password'] ?? '');
    $mode = (string)($body['mode'] ?? '');
    $stmt = $db->prepare('SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1');
    $stmt->execute([$id, $id]);
    $user = $stmt->fetch();
    if (!$user || !$user['is_active'] || !Security::verifyPassword($pw, (string)$user['password_hash'])) {
        Helpers::jsonResponse(['error' => 'Kullanıcı adı veya parola hatalı.'], 401);
    }
    if ($mode === 'admin' && !in_array($user['role'], ['super_admin', 'admin', 'staff'], true)) {
        Helpers::jsonResponse(['error' => 'Bu hesap yönetim paneli erişimine sahip değil.'], 403);
    }
    $payload = [
        'id' => (int)$user['id'],
        'username' => $user['username'],
        'email' => $user['email'],
        'fullName' => $user['full_name'],
        'role' => $user['role'],
    ];
    Helpers::jsonResponse(['token' => Security::signToken($payload, $secret), 'user' => $payload]);
}

if ($path === '/auth/register' && $method === 'POST') {
    $b = Helpers::readJsonBody();
    $fullName = trim((string)($b['fullName'] ?? ''));
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $phone = trim((string)($b['phone'] ?? ''));
    $pw = (string)($b['password'] ?? '');
    if (strlen($fullName) < 2 || !str_contains($email, '@') || strlen(preg_replace('/\D/', '', $phone) ?? '') < 10 || strlen($pw) < 6) {
        Helpers::jsonResponse(['error' => 'Ad soyad, geçerli e-posta, telefon ve en az 6 karakterli şifre zorunludur.'], 400);
    }
    $chk = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
    $chk->execute([$email]);
    if ($chk->fetch()) {
        Helpers::jsonResponse(['error' => 'Bu e-posta adresiyle kayıtlı bir hesap zaten mevcut.'], 409);
    }
    $username = preg_replace('/[^a-z0-9]/', '', explode('@', $email)[0]) . '_' . bin2hex(random_bytes(2));
    $db->prepare('INSERT INTO users (username, email, full_name, phone, company_name, password_hash, role) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$username, $email, $fullName, $phone, trim((string)($b['companyName'] ?? '')), Security::hashPassword($pw), 'customer']);
    $uid = (int)$db->lastInsertId();
    if (!empty($b['linkGuestOrders'])) {
        $db->prepare('UPDATE orders SET user_id = ? WHERE LOWER(email) = ? AND phone = ? AND user_id IS NULL')->execute([$uid, $email, $phone]);
    }
    $user = ['id' => $uid, 'username' => $username, 'email' => $email, 'fullName' => $fullName, 'role' => 'customer'];
    Helpers::jsonResponse(['token' => Security::signToken($user, $secret), 'user' => $user], 201);
}

if ($path === '/auth/me' && $method === 'GET') {
    $u = Auth::requireAuth($secret);
    $st = $db->prepare('SELECT id, username, email, full_name, phone, company_name, tax_office, tax_no, role FROM users WHERE id = ?');
    $st->execute([(int)$u['id']]);
    $row = $st->fetch() ?: $u;
    $addr = $db->prepare('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC');
    $addr->execute([(int)$u['id']]);
    Helpers::jsonResponse(['user' => $row, 'addresses' => $addr->fetchAll()]);
}

if ($path === '/auth/change-password' && $method === 'POST') {
    $u = Auth::requireAuth($secret);
    $b = Helpers::readJsonBody();
    $cur = (string)($b['currentPassword'] ?? '');
    $next = (string)($b['newPassword'] ?? '');
    if (strlen($next) < 8) Helpers::jsonResponse(['error' => 'En az 8 karakterli yeni parola gereklidir.'], 400);
    $st = $db->prepare('SELECT password_hash FROM users WHERE id = ?');
    $st->execute([(int)$u['id']]);
    $row = $st->fetch();
    if (!$row || !Security::verifyPassword($cur, (string)$row['password_hash'])) {
        Helpers::jsonResponse(['error' => 'Mevcut parola doğrulanamadı.'], 401);
    }
    $db->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([Security::hashPassword($next), (int)$u['id']]);
    Helpers::jsonResponse(['success' => true]);
}

if ($path === '/quotes' && $method === 'POST') {
    $body = Helpers::readJsonBody();
    $quoteCode = 'TKL-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
    $stmt = $db->prepare('INSERT INTO quotes (quote_code, full_name, company_name, phone, email, service_type, product_interest, description, attachment_name, contact_preference, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([
        $quoteCode,
        trim((string)($body['fullName'] ?? '')),
        trim((string)($body['companyName'] ?? '')),
        trim((string)($body['phone'] ?? '')),
        trim((string)($body['email'] ?? '')),
        trim((string)($body['serviceType'] ?? '')),
        trim((string)($body['productInterest'] ?? '')),
        trim((string)($body['description'] ?? '')),
        trim((string)($body['attachmentName'] ?? '')),
        trim((string)($body['contactPreference'] ?? 'Telefon')),
        'new',
    ]);
    Helpers::jsonResponse(['quoteCode' => $quoteCode, 'message' => 'Teklif talebiniz kaydedildi.'], 201);
}

if ($path === '/orders/track' && $method === 'POST') {
    $body = Helpers::readJsonBody();
    $order = OrderModule::trackVerified($db, (string)($body['orderCode'] ?? ''), (string)($body['verifier'] ?? ''));
    if (!$order) {
        Helpers::jsonResponse(['error' => 'Sipariş bulunamadı veya doğrulama bilgileri eşleşmedi.'], 404);
    }
    Helpers::jsonResponse(['order' => $order]);
}

if ($path === '/orders' && $method === 'POST') {
    $authUser = Auth::currentUser($secret);
    $body = Helpers::readJsonBody();
    $codes = OrderModule::createOrderCodes();
    $itemsInput = $body['items'] ?? [];
    if (!is_array($itemsInput) || count($itemsInput) === 0) {
        Helpers::jsonResponse(['error' => 'Sepet boş.'], 400);
    }
    $resolved = [];
    foreach ($itemsInput as $it) {
        $stmt = $db->prepare('SELECT id, name, sku, price, discount_price, vat_rate, stock_qty, track_stock FROM products WHERE id = ? AND is_active = 1');
        $stmt->execute([(int)($it['productId'] ?? 0)]);
        $prod = $stmt->fetch();
        if (!$prod) Helpers::jsonResponse(['error' => 'Ürün bulunamadı.'], 400);
        $qty = max(1, (int)($it['quantity'] ?? 1));
        if ((int)$prod['track_stock'] === 1 && (int)$prod['stock_qty'] < $qty) {
            Helpers::jsonResponse(['error' => $prod['name'] . ' için yeterli stok bulunmuyor.'], 400);
        }
        $unit = ($prod['discount_price'] !== null && (float)$prod['discount_price'] > 0) ? (float)$prod['discount_price'] : (float)$prod['price'];
        $resolved[] = [
            'productId' => (int)$prod['id'],
            'name' => $prod['name'],
            'sku' => $prod['sku'],
            'option' => (string)($it['option'] ?? ''),
            'unitPrice' => $unit,
            'vatRate' => (float)$prod['vat_rate'],
            'quantity' => $qty,
        ];
    }
    $cargoRow = $db->query("SELECT value_json FROM settings WHERE key_name = 'cargo'")->fetch();
    $cargoCfg = $cargoRow ? (json_decode((string)$cargoRow['value_json'], true) ?: []) : [];
    $totals = OrderModule::calculateTotals($resolved, (float)($cargoCfg['flatRate'] ?? 95), (float)($cargoCfg['freeThreshold'] ?? 2500));

    $paymentRow = $db->query("SELECT value_json FROM settings WHERE key_name = 'payment'")->fetch();
    $payCfg = $paymentRow ? (json_decode((string)$paymentRow['value_json'], true) ?: []) : [];
    $methodChoice = in_array($body['paymentMethod'] ?? '', ['bank_transfer', 'credit_card', 'alternative'], true) ? $body['paymentMethod'] : 'bank_transfer';
    $isCardTestPaid = ($methodChoice === 'credit_card' && ($payCfg['creditCardMode'] ?? '') === 'test' && !empty($body['testCardAccepted']));

    $phone = trim((string)($body['phone'] ?? ''));
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $cStmt = $db->prepare("SELECT id FROM customers WHERE phone = ? OR (email != '' AND LOWER(email) = ?) LIMIT 1");
    $cStmt->execute([$phone, $email]);
    $cust = $cStmt->fetch();
    if (!$cust) {
        $cCode = 'MUS-' . strtoupper(bin2hex(random_bytes(3)));
        $db->prepare('INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$cCode, !empty($body['companyName']) ? 'corporate' : 'individual', trim((string)$body['fullName']), trim((string)($body['companyName'] ?? '')), $phone, $email, trim((string)$body['address']), trim((string)$body['city']), trim((string)$body['district']), trim((string)($body['taxOffice'] ?? '')), trim((string)($body['taxNo'] ?? '')), $authUser['id'] ?? null]);
        $custId = (int)$db->lastInsertId();
    } else {
        $custId = (int)$cust['id'];
    }

    $payStatus = $isCardTestPaid ? 'paid' : 'pending';
    $ordStatus = $isCardTestPaid ? 'preparing' : 'pending_payment';
    $stmt = $db->prepare('INSERT INTO orders (order_code, tracking_token, customer_id, user_id, is_guest, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, order_note, items_json, subtotal, vat_total, shipping_cost, grand_total, payment_method, payment_status, order_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([
        $codes['order_code'], $codes['tracking_token'], $custId, $authUser['id'] ?? null, $authUser ? 0 : 1,
        trim((string)$body['fullName']), trim((string)($body['companyName'] ?? '')), $phone, $email,
        trim((string)$body['address']), trim((string)$body['city']), trim((string)$body['district']),
        trim((string)($body['taxOffice'] ?? '')), trim((string)($body['taxNo'] ?? '')), trim((string)($body['orderNote'] ?? '')),
        json_encode($resolved, JSON_UNESCAPED_UNICODE), $totals['subtotal'], $totals['vatTotal'], $totals['shippingCost'],
        $totals['grandTotal'], $methodChoice, $payStatus, $ordStatus,
    ]);
    $orderId = (int)$db->lastInsertId();

    $dec = $db->prepare('UPDATE products SET stock_qty = GREATEST(0, stock_qty - ?) WHERE id = ? AND track_stock = 1');
    foreach ($resolved as $ri) $dec->execute([$ri['quantity'], $ri['productId']]);

    $saleCode = 'SAT-' . strtoupper(bin2hex(random_bytes(3)));
    $db->prepare("INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, order_id, sale_date, items_json, subtotal, vat_total, total_amount, paid_amount, payment_method, description, status) VALUES (?, 'product', ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, 'active')")
        ->execute([$saleCode, $custId, trim((string)($body['companyName'] ?: $body['fullName'])), $orderId, json_encode($resolved, JSON_UNESCAPED_UNICODE), $totals['subtotal'], $totals['vatTotal'], $totals['grandTotal'], $isCardTestPaid ? $totals['grandTotal'] : 0, $methodChoice, 'ULCStore siparişi: ' . $codes['order_code']]);

    NotificationModule::dispatchOrLog($db, 'email', $email, 'email_order_created', 'Siparişiniz Alındı', $codes['order_code']);
    Helpers::jsonResponse([
        'orderCode' => $codes['order_code'],
        'trackingToken' => $codes['tracking_token'],
        'subtotal' => $totals['subtotal'],
        'vatTotal' => $totals['vatTotal'],
        'shippingCost' => $totals['shippingCost'],
        'grandTotal' => $totals['grandTotal'],
        'paymentMethod' => $methodChoice,
        'paymentStatus' => $payStatus,
        'orderStatus' => $ordStatus,
    ], 201);
}

if ($path === '/member/orders' && $method === 'GET') {
    $u = Auth::requireAuth($secret);
    $st = $db->prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(email) = ? ORDER BY id DESC');
    $st->execute([(int)$u['id'], strtolower((string)$u['email'])]);
    Helpers::jsonResponse(['orders' => $st->fetchAll()]);
}

if ($path === '/member/profile' && $method === 'PUT') {
    $u = Auth::requireAuth($secret);
    $b = Helpers::readJsonBody();
    $db->prepare('UPDATE users SET full_name = ?, phone = ?, company_name = ?, tax_office = ?, tax_no = ? WHERE id = ?')
        ->execute([trim((string)($b['fullName'] ?? $u['fullName'])), trim((string)($b['phone'] ?? '')), trim((string)($b['companyName'] ?? '')), trim((string)($b['taxOffice'] ?? '')), trim((string)($b['taxNo'] ?? '')), (int)$u['id']]);
    Helpers::jsonResponse(['success' => true]);
}

if ($path === '/member/addresses' && $method === 'POST') {
    $u = Auth::requireAuth($secret);
    $b = Helpers::readJsonBody();
    if (empty($b['label']) || empty($b['fullName']) || empty($b['phone']) || empty($b['address']) || empty($b['city']) || empty($b['district'])) {
        Helpers::jsonResponse(['error' => 'Tüm adres alanlarını doldurunuz.'], 400);
    }
    $db->prepare('INSERT INTO customer_addresses (user_id, label, full_name, phone, address, city, district) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([(int)$u['id'], trim((string)$b['label']), trim((string)$b['fullName']), trim((string)$b['phone']), trim((string)$b['address']), trim((string)$b['city']), trim((string)$b['district'])]);
    Helpers::jsonResponse(['success' => true], 201);
}

if (str_starts_with($path, '/admin/')) {
    $admin = Auth::requireAdmin($secret);
    if (AdminApiHandler::handle($db, $admin, $path, $method)) {
        exit;
    }
}

Helpers::jsonResponse(['error' => 'Endpoint bulunamadı: ' . $path], 404);
