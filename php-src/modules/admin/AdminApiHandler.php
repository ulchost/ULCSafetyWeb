<?php
declare(strict_types=1);

namespace ULC\Modules\Admin;

use PDO;
use ULC\Core\Helpers;
use ULC\Core\Security;
use ULC\Modules\Accounting\AccountingModule;
use ULC\Modules\Backup\BackupModule;

class AdminApiHandler
{
    public static function handle(PDO $db, array $admin, string $path, string $method): bool
    {
        $actor = (string)($admin['username'] ?? 'admin');

        // 1. Dashboard KPIs
        if ($path === '/admin/dashboard' && $method === 'GET') {
            $today = date('Y-m-d');
            $monthPrefix = date('Y-m');
            $sales = $db->query("SELECT total_amount, paid_amount, sale_date, status FROM sales")->fetchAll();
            $totalSales = 0.0;
            $todaySales = 0.0;
            $monthSales = 0.0;
            foreach ($sales as $s) {
                if ($s['status'] !== 'active') continue;
                $amt = (float)$s['total_amount'];
                $totalSales += $amt;
                if ((string)$s['sale_date'] === $today) $todaySales += $amt;
                if (str_starts_with((string)$s['sale_date'], $monthPrefix)) $monthSales += $amt;
            }

            $orders = $db->query('SELECT order_status, payment_status FROM orders')->fetchAll();
            $pendingOrders = 0;
            $awaitingPaymentOrders = 0;
            $readyToShipOrders = 0;
            $completedOrders = 0;
            foreach ($orders as $o) {
                if (in_array($o['order_status'], ['pending_payment', 'preparing'], true)) $pendingOrders++;
                if ($o['payment_status'] === 'pending' && $o['order_status'] !== 'cancelled') $awaitingPaymentOrders++;
                if ($o['order_status'] === 'preparing') $readyToShipOrders++;
                if ($o['order_status'] === 'delivered') $completedOrders++;
            }

            $customers = $db->query('SELECT is_active, created_at FROM customers')->fetchAll();
            $activeCustomers = 0;
            $newCustomers = 0;
            foreach ($customers as $c) {
                if ((int)$c['is_active'] === 1) $activeCustomers++;
                if (str_starts_with((string)$c['created_at'], $monthPrefix)) $newCustomers++;
            }

            $jobs = $db->query('SELECT status FROM jobs')->fetchAll();
            $pendingJobs = 0;
            $activeJobs = 0;
            $completedJobs = 0;
            foreach ($jobs as $j) {
                $st = (string)$j['status'];
                if (in_array($st, ['Yeni İş', 'Teklif Hazırlanıyor', 'Teklif Verildi', 'Onay Bekliyor', 'Beklemede'], true)) $pendingJobs++;
                elseif (in_array($st, ['Onaylandı', 'Tasarım Aşamasında', 'Baskı Aşamasında', 'Uygulama Aşamasında'], true)) $activeJobs++;
                elseif (in_array($st, ['Tamamlandı', 'Teslim Edildi'], true)) $completedJobs++;
            }

            $collectionsSum = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM collections WHERE status = 'active'")->fetchColumn();
            $expensesSum = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE status = 'active'")->fetchColumn();
            $accounts = $db->query('SELECT id, name, account_type, balance FROM cash_bank_accounts WHERE is_active = 1')->fetchAll();
            $cashBalance = 0.0;
            foreach ($accounts as $acc) $cashBalance += (float)$acc['balance'];

            $lowStockProducts = $db->query('SELECT id, name, sku, stock_qty FROM products WHERE track_stock = 1 AND stock_qty <= 15 ORDER BY stock_qty ASC LIMIT 8')->fetchAll();
            $totalProducts = (int)$db->query('SELECT COUNT(*) FROM products')->fetchColumn();

            Helpers::jsonResponse([
                'kpis' => [
                    'totalSales' => round($totalSales, 2),
                    'todaySales' => round($todaySales, 2),
                    'monthSales' => round($monthSales, 2),
                    'pendingOrders' => $pendingOrders,
                    'awaitingPaymentOrders' => $awaitingPaymentOrders,
                    'readyToShipOrders' => $readyToShipOrders,
                    'completedOrders' => $completedOrders,
                    'activeCustomers' => $activeCustomers,
                    'newCustomers' => $newCustomers,
                    'pendingJobs' => $pendingJobs,
                    'activeJobs' => $activeJobs,
                    'completedJobs' => $completedJobs,
                    'totalCollections' => round($collectionsSum, 2),
                    'totalReceivables' => round(max(0.0, $totalSales - $collectionsSum), 2),
                    'totalExpenses' => round($expensesSum, 2),
                    'cashBalance' => round($cashBalance, 2),
                    'totalProducts' => $totalProducts,
                ],
                'accounts' => $accounts,
                'lowStockProducts' => $lowStockProducts,
            ]);
        }

        // 2. Categories
        if ($path === '/admin/categories' && $method === 'GET') {
            Helpers::jsonResponse(['categories' => $db->query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC')->fetchAll()]);
        }
        if ($path === '/admin/categories' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $name = trim((string)($b['name'] ?? ''));
            if ($name === '') Helpers::jsonResponse(['error' => 'Kategori adı zorunludur.'], 400);
            $slug = Helpers::slugify($name) ?: ('kat-' . time());
            $stmt = $db->prepare('INSERT INTO categories (name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$name, $slug, (string)($b['description'] ?? ''), (int)($b['sort_order'] ?? 0), ($b['is_active'] ?? 1) ? 1 : 0]);
            $id = (int)$db->lastInsertId();
            Helpers::audit($db, $actor, 'CREATE_CATEGORY', 'categories', (string)$id, $name);
            Helpers::jsonResponse(['id' => $id], 201);
        }
        if (preg_match('#^/admin/categories/(\d+)$#', $path, $m)) {
            $id = (int)$m[1];
            if ($method === 'PUT') {
                $b = Helpers::readJsonBody();
                $stmt = $db->prepare('UPDATE categories SET name = ?, description = ?, sort_order = ?, is_active = ? WHERE id = ?');
                $stmt->execute([trim((string)($b['name'] ?? '')), (string)($b['description'] ?? ''), (int)($b['sort_order'] ?? 0), ($b['is_active'] ?? 1) ? 1 : 0, $id]);
                Helpers::audit($db, $actor, 'UPDATE_CATEGORY', 'categories', (string)$id, (string)($b['name'] ?? ''));
                Helpers::jsonResponse(['success' => true]);
            }
            if ($method === 'DELETE') {
                $chk = $db->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
                $chk->execute([$id]);
                if ((int)$chk->fetchColumn() > 0) {
                    Helpers::jsonResponse(['error' => 'Bu kategoriye bağlı ürünler bulunduğu için silinemez.'], 409);
                }
                $db->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
                Helpers::audit($db, $actor, 'DELETE_CATEGORY', 'categories', (string)$id, 'Kategori silindi');
                Helpers::jsonResponse(['success' => true]);
            }
        }

        // 3. Products
        if ($path === '/admin/products' && $method === 'GET') {
            $rows = $db->query('SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.sort_order ASC, p.id DESC')->fetchAll();
            Helpers::jsonResponse(['products' => $rows]);
        }
        if ($path === '/admin/products' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $name = trim((string)($b['name'] ?? ''));
            $catId = (int)($b['category_id'] ?? 0);
            if ($name === '' || $catId <= 0) Helpers::jsonResponse(['error' => 'Ürün adı ve kategori zorunludur.'], 400);
            $code = trim((string)($b['code'] ?? ('ULC-' . strtoupper(bin2hex(random_bytes(2))))));
            $sku = trim((string)($b['sku'] ?? ('SKU-' . strtoupper(bin2hex(random_bytes(3))))));
            $slug = Helpers::slugify((string)($b['slug'] ?? $name)) ?: ('urun-' . time());
            $stmt = $db->prepare('INSERT INTO products (name, code, sku, barcode, category_id, sub_category, description, specs_json, image_url, price, discount_price, vat_rate, stock_qty, track_stock, dimensions, material, color, options_json, lead_time, seo_title, seo_description, slug, is_active, is_featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                $name, $code, $sku, (string)($b['barcode'] ?? ''), $catId, (string)($b['sub_category'] ?? ''),
                (string)($b['description'] ?? ''), json_encode($b['specs'] ?? new \stdClass(), JSON_UNESCAPED_UNICODE),
                (string)($b['image_url'] ?? '/src/assets/images/product_safety_signs_1795913387455.jpg'),
                (float)($b['price'] ?? 0), !empty($b['discount_price']) ? (float)$b['discount_price'] : null,
                (float)($b['vat_rate'] ?? 20), (int)($b['stock_qty'] ?? 0), !empty($b['track_stock']) ? 1 : 0,
                (string)($b['dimensions'] ?? ''), (string)($b['material'] ?? ''), (string)($b['color'] ?? ''),
                json_encode(is_array($b['options'] ?? null) ? $b['options'] : [], JSON_UNESCAPED_UNICODE),
                (string)($b['lead_time'] ?? '1-3 İş Günü'),
                (string)($b['seo_title'] ?? ($name . ' | ULCStore')),
                (string)($b['seo_description'] ?? mb_substr((string)($b['description'] ?? ''), 0, 155)),
                $slug, ($b['is_active'] ?? 1) ? 1 : 0, !empty($b['is_featured']) ? 1 : 0, (int)($b['sort_order'] ?? 0)
            ]);
            $id = (int)$db->lastInsertId();
            Helpers::audit($db, $actor, 'CREATE_PRODUCT', 'products', (string)$id, $name);
            Helpers::jsonResponse(['id' => $id], 201);
        }
        if (preg_match('#^/admin/products/(\d+)$#', $path, $m)) {
            $id = (int)$m[1];
            if ($method === 'PUT') {
                $b = Helpers::readJsonBody();
                $stmt = $db->prepare('UPDATE products SET name=?, code=?, category_id=?, sub_category=?, description=?, image_url=?, price=?, discount_price=?, vat_rate=?, stock_qty=?, track_stock=?, dimensions=?, material=?, color=?, lead_time=?, is_active=?, is_featured=? WHERE id=?');
                $stmt->execute([
                    trim((string)($b['name'] ?? '')), trim((string)($b['code'] ?? '')), (int)($b['category_id'] ?? 1),
                    (string)($b['sub_category'] ?? ''), (string)($b['description'] ?? ''), (string)($b['image_url'] ?? ''),
                    (float)($b['price'] ?? 0), !empty($b['discount_price']) ? (float)$b['discount_price'] : null,
                    (float)($b['vat_rate'] ?? 20), (int)($b['stock_qty'] ?? 0), !empty($b['track_stock']) ? 1 : 0,
                    (string)($b['dimensions'] ?? ''), (string)($b['material'] ?? ''), (string)($b['color'] ?? ''),
                    (string)($b['lead_time'] ?? '1-3 İş Günü'), !empty($b['is_active']) ? 1 : 0, !empty($b['is_featured']) ? 1 : 0, $id
                ]);
                Helpers::audit($db, $actor, 'UPDATE_PRODUCT', 'products', (string)$id, (string)($b['name'] ?? ''));
                Helpers::jsonResponse(['success' => true]);
            }
            if ($method === 'DELETE') {
                $db->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
                Helpers::audit($db, $actor, 'DELETE_PRODUCT', 'products', (string)$id, 'Ürün silindi');
                Helpers::jsonResponse(['success' => true]);
            }
        }

        // 4. Orders
        if ($path === '/admin/orders' && $method === 'GET') {
            Helpers::jsonResponse(['orders' => $db->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll()]);
        }
        if (preg_match('#^/admin/orders/(\d+)$#', $path, $m) && $method === 'PATCH') {
            $id = (int)$m[1];
            $b = Helpers::readJsonBody();
            $st = $db->prepare('SELECT * FROM orders WHERE id = ?');
            $st->execute([$id]);
            $existing = $st->fetch();
            if (!$existing) Helpers::jsonResponse(['error' => 'Sipariş bulunamadı.'], 404);

            $nextOrderStatus = (string)($b['order_status'] ?? $existing['order_status']);
            $nextPayStatus = (string)($b['payment_status'] ?? $existing['payment_status']);
            $nextCargo = (string)($b['cargo_company'] ?? $existing['cargo_company']);
            $nextTrackNo = (string)($b['cargo_tracking_no'] ?? $existing['cargo_tracking_no']);
            $nextTrackUrl = (string)($b['cargo_tracking_url'] ?? $existing['cargo_tracking_url']);

            $db->prepare('UPDATE orders SET order_status = ?, payment_status = ?, cargo_company = ?, cargo_tracking_no = ?, cargo_tracking_url = ? WHERE id = ?')
                ->execute([$nextOrderStatus, $nextPayStatus, $nextCargo, $nextTrackNo, $nextTrackUrl, $id]);

            if ($existing['payment_status'] !== 'paid' && $nextPayStatus === 'paid') {
                $sStmt = $db->prepare("SELECT id, total_amount FROM sales WHERE order_id = ? AND status = 'active' LIMIT 1");
                $sStmt->execute([$id]);
                $sale = $sStmt->fetch();
                if ($sale) {
                    $db->prepare('UPDATE sales SET paid_amount = ? WHERE id = ?')->execute([$sale['total_amount'], $sale['id']]);
                    $colCode = 'TAH-' . strtoupper(bin2hex(random_bytes(3)));
                    $accId = ($existing['payment_method'] === 'cash') ? 1 : 2;
                    $db->prepare("INSERT INTO collections (collection_code, customer_id, sale_id, amount, method, account_id, collection_date, notes, status) VALUES (?, ?, ?, ?, ?, ?, CURDATE(), ?, 'active')")
                        ->execute([$colCode, $existing['customer_id'], $sale['id'], $sale['total_amount'], $existing['payment_method'], $accId, $existing['order_code'] . ' ödeme onayı']);
                    $db->prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?')->execute([$sale['total_amount'], $accId]);
                }
            }
            Helpers::audit($db, $actor, 'UPDATE_ORDER', 'orders', (string)$id, "Durum: $nextOrderStatus");
            Helpers::jsonResponse(['success' => true]);
        }

        // 5. Quotes
        if ($path === '/admin/quotes' && $method === 'GET') {
            Helpers::jsonResponse(['quotes' => $db->query('SELECT * FROM quotes ORDER BY id DESC')->fetchAll()]);
        }
        if (preg_match('#^/admin/quotes/(\d+)$#', $path, $m) && $method === 'PATCH') {
            $id = (int)$m[1];
            $b = Helpers::readJsonBody();
            $db->prepare('UPDATE quotes SET status = ? WHERE id = ?')->execute([(string)($b['status'] ?? 'reviewing'), $id]);
            Helpers::audit($db, $actor, 'UPDATE_QUOTE', 'quotes', (string)$id, (string)($b['status'] ?? 'reviewing'));
            Helpers::jsonResponse(['success' => true]);
        }
        if (preg_match('#^/admin/quotes/(\d+)/convert$#', $path, $m) && $method === 'POST') {
            $id = (int)$m[1];
            $b = Helpers::readJsonBody();
            $st = $db->prepare('SELECT * FROM quotes WHERE id = ?');
            $st->execute([$id]);
            $quote = $st->fetch();
            if (!$quote) Helpers::jsonResponse(['error' => 'Teklif kaydı bulunamadı.'], 404);

            $cStmt = $db->prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1');
            $cStmt->execute([(string)$quote['phone']]);
            $cust = $cStmt->fetch();
            if (!$cust) {
                $cCode = 'MUS-' . strtoupper(bin2hex(random_bytes(2)));
                $db->prepare('INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email) VALUES (?, ?, ?, ?, ?, ?)')
                    ->execute([$cCode, $quote['company_name'] ? 'corporate' : 'individual', $quote['full_name'], $quote['company_name'], $quote['phone'], $quote['email']]);
                $custId = (int)$db->lastInsertId();
            } else {
                $custId = (int)$cust['id'];
            }

            $total = max(0.0, (float)($b['amount'] ?? 0));
            if (($b['targetType'] ?? 'job') === 'sale') {
                $saleCode = 'SAT-' . strtoupper(bin2hex(random_bytes(3)));
                $db->prepare("INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, sale_date, items_json, subtotal, vat_total, total_amount, paid_amount, payment_method, description, status) VALUES (?, 'service', ?, ?, CURDATE(), ?, ?, 0, ?, 0, 'bank_transfer', ?, 'active')")
                    ->execute([$saleCode, $custId, $quote['company_name'] ?: $quote['full_name'], json_encode([['name' => $quote['service_type'], 'qty' => 1, 'unitPrice' => $total]], JSON_UNESCAPED_UNICODE), $total, $total, $quote['quote_code'] . ' teklifinden dönüştürüldü']);
                $saleId = (int)$db->lastInsertId();
                $db->prepare("UPDATE quotes SET status = 'converted', converted_sale_id = ? WHERE id = ?")->execute([$saleId, $id]);
                Helpers::jsonResponse(['success' => true, 'saleCode' => $saleCode]);
            }

            $jobCode = 'IS-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
            $db->prepare("INSERT INTO jobs (job_code, customer_id, company_name, title, category, created_date, status, description, total_amount, paid_amount) VALUES (?, ?, ?, ?, ?, CURDATE(), 'Onaylandı', ?, ?, 0)")
                ->execute([$jobCode, $custId, $quote['company_name'] ?: $quote['full_name'], $quote['service_type'] . ' — ' . ($quote['company_name'] ?: $quote['full_name']), $quote['service_type'], $quote['description'], $total]);
            $jobId = (int)$db->lastInsertId();
            $db->prepare("UPDATE quotes SET status = 'converted', converted_job_id = ? WHERE id = ?")->execute([$jobId, $id]);
            Helpers::jsonResponse(['success' => true, 'jobCode' => $jobCode]);
        }

        // 6. Customers & Ledger
        if ($path === '/admin/customers' && $method === 'GET') {
            $customers = $db->query('SELECT * FROM customers ORDER BY id DESC')->fetchAll();
            $out = [];
            foreach ($customers as $c) {
                $cid = (int)$c['id'];
                $sTot = (float)$db->query("SELECT COALESCE(SUM(total_amount),0) FROM sales WHERE customer_id = $cid AND status = 'active'")->fetchColumn();
                $cTot = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM collections WHERE customer_id = $cid AND status = 'active'")->fetchColumn();
                $c['ledger'] = ['totalSales' => round($sTot, 2), 'totalCollected' => round($cTot, 2), 'balanceDue' => round(max(0.0, $sTot - $cTot), 2)];
                $out[] = $c;
            }
            Helpers::jsonResponse(['customers' => $out]);
        }
        if ($path === '/admin/customers' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            if (empty($b['full_name']) || empty($b['phone'])) Helpers::jsonResponse(['error' => 'Ad soyad ve telefon zorunludur.'], 400);
            $code = 'MUS-' . strtoupper(bin2hex(random_bytes(3)));
            $tc = trim((string)($b['tc_no'] ?? ''));
            $tcMasked = strlen($tc) === 11 ? (substr($tc, 0, 3) . '******' . substr($tc, -2)) : '';
            $db->prepare('INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, tc_no_masked, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$code, ($b['customer_type'] ?? 'individual') === 'corporate' ? 'corporate' : 'individual', trim((string)$b['full_name']), trim((string)($b['company_name'] ?? '')), trim((string)$b['phone']), trim((string)($b['email'] ?? '')), trim((string)($b['address'] ?? '')), trim((string)($b['city'] ?? 'Adıyaman')), trim((string)($b['district'] ?? 'Merkez')), trim((string)($b['tax_office'] ?? '')), trim((string)($b['tax_no'] ?? '')), $tcMasked, trim((string)($b['notes'] ?? ''))]);
            $id = (int)$db->lastInsertId();
            Helpers::audit($db, $actor, 'CREATE_CUSTOMER', 'customers', (string)$id, (string)$b['full_name']);
            Helpers::jsonResponse(['id' => $id, 'customer_code' => $code], 201);
        }
        if (preg_match('#^/admin/customers/(\d+)$#', $path, $m) && $method === 'GET') {
            $cid = (int)$m[1];
            $st = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $st->execute([$cid]);
            $cust = $st->fetch();
            if (!$cust) Helpers::jsonResponse(['error' => 'Müşteri bulunamadı.'], 404);
            $sTot = (float)$db->query("SELECT COALESCE(SUM(total_amount),0) FROM sales WHERE customer_id = $cid AND status = 'active'")->fetchColumn();
            $cTot = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM collections WHERE customer_id = $cid AND status = 'active'")->fetchColumn();
            Helpers::jsonResponse([
                'customer' => $cust,
                'orders' => $db->query("SELECT * FROM orders WHERE customer_id = $cid ORDER BY id DESC")->fetchAll(),
                'jobs' => $db->query("SELECT * FROM jobs WHERE customer_id = $cid ORDER BY id DESC")->fetchAll(),
                'sales' => $db->query("SELECT * FROM sales WHERE customer_id = $cid ORDER BY id DESC")->fetchAll(),
                'collections' => $db->query("SELECT * FROM collections WHERE customer_id = $cid ORDER BY id DESC")->fetchAll(),
                'ledger' => ['totalSales' => round($sTot, 2), 'totalCollected' => round($cTot, 2), 'balanceDue' => round(max(0.0, $sTot - $cTot), 2)],
            ]);
        }

        // 7. Jobs
        if ($path === '/admin/jobs' && $method === 'GET') {
            $rows = $db->query('SELECT j.*, c.full_name AS customer_name, c.phone AS customer_phone FROM jobs j LEFT JOIN customers c ON c.id = j.customer_id ORDER BY j.id DESC')->fetchAll();
            foreach ($rows as &$j) {
                $tot = (float)$j['total_amount'];
                $paid = (float)$j['paid_amount'];
                $exp = (float)$j['expenses_total'];
                $j['financials'] = ['totalAmount' => $tot, 'paidAmount' => $paid, 'remainingBalance' => round(max(0.0, $tot - $paid), 2), 'expensesTotal' => $exp, 'netProfit' => round($tot - $exp, 2)];
            }
            Helpers::jsonResponse(['jobs' => $rows]);
        }
        if ($path === '/admin/jobs' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $cid = (int)($b['customer_id'] ?? 0);
            if ($cid <= 0 || empty($b['title'])) Helpers::jsonResponse(['error' => 'Müşteri ve iş tanımı zorunludur.'], 400);
            $cStmt = $db->prepare('SELECT company_name, full_name FROM customers WHERE id = ?');
            $cStmt->execute([$cid]);
            $cust = $cStmt->fetch();
            if (!$cust) Helpers::jsonResponse(['error' => 'Seçilen müşteri bulunamadı.'], 404);
            $jobCode = 'IS-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
            $db->prepare('INSERT INTO jobs (job_code, customer_id, company_name, title, category, created_date, planned_delivery_date, status, description, notes, total_amount, paid_amount, expenses_total, delivery_info) VALUES (?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$jobCode, $cid, $cust['company_name'] ?: $cust['full_name'], trim((string)$b['title']), (string)($b['category'] ?? 'Tasarım, Baskı ve Uygulama'), !empty($b['planned_delivery_date']) ? $b['planned_delivery_date'] : null, (string)($b['status'] ?? 'Yeni İş'), (string)($b['description'] ?? ''), (string)($b['notes'] ?? ''), (float)($b['total_amount'] ?? 0), (float)($b['paid_amount'] ?? 0), (float)($b['expenses_total'] ?? 0), (string)($b['delivery_info'] ?? '')]);
            $id = (int)$db->lastInsertId();
            Helpers::audit($db, $actor, 'CREATE_JOB', 'jobs', (string)$id, $jobCode);
            Helpers::jsonResponse(['id' => $id, 'job_code' => $jobCode], 201);
        }
        if (preg_match('#^/admin/jobs/(\d+)$#', $path, $m) && $method === 'PATCH') {
            $id = (int)$m[1];
            $b = Helpers::readJsonBody();
            $st = $db->prepare('SELECT * FROM jobs WHERE id = ?');
            $st->execute([$id]);
            $job = $st->fetch();
            if (!$job) Helpers::jsonResponse(['error' => 'İş kaydı bulunamadı.'], 404);
            $nextStatus = (string)($b['status'] ?? $job['status']);
            $completedDate = in_array($nextStatus, ['Tamamlandı', 'Teslim Edildi'], true) ? date('Y-m-d') : $job['completed_date'];
            $db->prepare('UPDATE jobs SET status=?, notes=?, total_amount=?, paid_amount=?, expenses_total=?, delivery_info=?, completed_date=? WHERE id=?')
                ->execute([$nextStatus, $b['notes'] ?? $job['notes'], isset($b['total_amount']) ? (float)$b['total_amount'] : $job['total_amount'], isset($b['paid_amount']) ? (float)$b['paid_amount'] : $job['paid_amount'], isset($b['expenses_total']) ? (float)$b['expenses_total'] : $job['expenses_total'], $b['delivery_info'] ?? $job['delivery_info'], $completedDate, $id]);
            Helpers::audit($db, $actor, 'UPDATE_JOB', 'jobs', (string)$id, $nextStatus);
            Helpers::jsonResponse(['success' => true]);
        }

        // 8. Accounting
        if ($path === '/admin/accounting/overview' && $method === 'GET') {
            Helpers::jsonResponse([
                'sales' => $db->query('SELECT * FROM sales ORDER BY id DESC')->fetchAll(),
                'collections' => $db->query('SELECT * FROM collections ORDER BY id DESC')->fetchAll(),
                'expenses' => $db->query('SELECT * FROM expenses ORDER BY id DESC')->fetchAll(),
                'accounts' => $db->query('SELECT * FROM cash_bank_accounts ORDER BY id ASC')->fetchAll(),
                'transactions' => $db->query('SELECT * FROM account_transactions ORDER BY id DESC LIMIT 40')->fetchAll(),
                'summary' => AccountingModule::getProfitLossSummary($db),
            ]);
        }
        if ($path === '/admin/sales' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $total = round((float)($b['total_amount'] ?? 0), 2);
            if (empty($b['customer_name']) || $total <= 0) Helpers::jsonResponse(['error' => 'Müşteri adı ve geçerli satış tutarı zorunludur.'], 400);
            $vatRate = (float)($b['vat_rate'] ?? 20);
            $subtotal = round($total / (1 + $vatRate / 100), 2);
            $vatTotal = round($total - $subtotal, 2);
            $paid = round(min($total, max(0.0, (float)($b['paid_amount'] ?? 0))), 2);
            $saleCode = 'SAT-' . strtoupper(bin2hex(random_bytes(3)));
            $db->prepare("INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, job_id, sale_date, items_json, subtotal, vat_total, discount_total, total_amount, paid_amount, payment_method, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')")
                ->execute([$saleCode, (string)($b['sale_type'] ?? 'manual'), !empty($b['customer_id']) ? (int)$b['customer_id'] : null, trim((string)$b['customer_name']), !empty($b['job_id']) ? (int)$b['job_id'] : null, (string)($b['sale_date'] ?? date('Y-m-d')), json_encode($b['items'] ?? [['name' => $b['description'] ?? 'Satış', 'qty' => 1, 'unitPrice' => $subtotal]], JSON_UNESCAPED_UNICODE), $subtotal, $vatTotal, (float)($b['discount_total'] ?? 0), $total, $paid, (string)($b['payment_method'] ?? 'bank_transfer'), (string)($b['description'] ?? '')]);
            $saleId = (int)$db->lastInsertId();
            if ($paid > 0) {
                $accId = (int)($b['account_id'] ?? (($b['payment_method'] ?? '') === 'cash' ? 1 : 2));
                $colCode = 'TAH-' . strtoupper(bin2hex(random_bytes(3)));
                $db->prepare("INSERT INTO collections (collection_code, customer_id, sale_id, job_id, amount, method, account_id, collection_date, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, 'active')")
                    ->execute([$colCode, !empty($b['customer_id']) ? (int)$b['customer_id'] : null, $saleId, !empty($b['job_id']) ? (int)$b['job_id'] : null, $paid, (string)($b['payment_method'] ?? 'cash'), $accId, $saleCode . ' peşin tahsilat']);
                $db->prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?')->execute([$paid, $accId]);
                $db->prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)')
                    ->execute([$accId, 'inflow', $paid, 'sale', $saleId, $saleCode . ' tahsilatı']);
            }
            Helpers::audit($db, $actor, 'CREATE_SALE', 'sales', (string)$saleId, $saleCode);
            Helpers::jsonResponse(['id' => $saleId, 'sale_code' => $saleCode], 201);
        }
        if (preg_match('#^/admin/sales/(\d+)/reverse$#', $path, $m) && $method === 'POST') {
            $id = (int)$m[1];
            $db->prepare("UPDATE sales SET status = 'reversed' WHERE id = ?")->execute([$id]);
            Helpers::audit($db, $actor, 'REVERSE_SALE', 'sales', (string)$id, 'Satış ters kayıt');
            Helpers::jsonResponse(['success' => true]);
        }
        if ($path === '/admin/collections' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $amount = round((float)($b['amount'] ?? 0), 2);
            if ($amount <= 0) Helpers::jsonResponse(['error' => 'Tahsilat tutarı sıfırdan büyük olmalıdır.'], 400);
            $accId = (int)($b['account_id'] ?? (($b['method'] ?? '') === 'cash' ? 1 : 2));
            $colCode = 'TAH-' . strtoupper(bin2hex(random_bytes(3)));
            $db->prepare("INSERT INTO collections (collection_code, customer_id, sale_id, job_id, amount, method, account_id, collection_date, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')")
                ->execute([$colCode, !empty($b['customer_id']) ? (int)$b['customer_id'] : null, !empty($b['sale_id']) ? (int)$b['sale_id'] : null, !empty($b['job_id']) ? (int)$b['job_id'] : null, $amount, (string)($b['method'] ?? 'cash'), $accId, (string)($b['collection_date'] ?? date('Y-m-d')), (string)($b['notes'] ?? '')]);
            $colId = (int)$db->lastInsertId();
            $db->prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?')->execute([$amount, $accId]);
            $db->prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$accId, 'inflow', $amount, 'collection', $colId, $colCode . ' tahsilat']);
            if (!empty($b['job_id'])) {
                $db->prepare('UPDATE jobs SET paid_amount = paid_amount + ? WHERE id = ?')->execute([$amount, (int)$b['job_id']]);
            }
            if (!empty($b['sale_id'])) {
                $db->prepare('UPDATE sales SET paid_amount = LEAST(total_amount, paid_amount + ?) WHERE id = ?')->execute([$amount, (int)$b['sale_id']]);
            }
            Helpers::audit($db, $actor, 'CREATE_COLLECTION', 'collections', (string)$colId, $colCode);
            Helpers::jsonResponse(['id' => $colId, 'collection_code' => $colCode], 201);
        }
        if (preg_match('#^/admin/collections/(\d+)/reverse$#', $path, $m) && $method === 'POST') {
            $id = (int)$m[1];
            $st = $db->prepare('SELECT * FROM collections WHERE id = ?');
            $st->execute([$id]);
            $col = $st->fetch();
            if (!$col || $col['status'] === 'reversed') Helpers::jsonResponse(['error' => 'Tahsilat kaydı bulunamadı veya zaten ters kayıt.'], 400);
            $db->prepare("UPDATE collections SET status = 'reversed' WHERE id = ?")->execute([$id]);
            $db->prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?')->execute([$col['amount'], $col['account_id']]);
            $db->prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$col['account_id'], 'reversal', $col['amount'], 'collection', $id, $col['collection_code'] . ' ters kayıt']);
            if ($col['job_id']) $db->prepare('UPDATE jobs SET paid_amount = GREATEST(0, paid_amount - ?) WHERE id = ?')->execute([$col['amount'], $col['job_id']]);
            if ($col['sale_id']) $db->prepare('UPDATE sales SET paid_amount = GREATEST(0, paid_amount - ?) WHERE id = ?')->execute([$col['amount'], $col['sale_id']]);
            Helpers::audit($db, $actor, 'REVERSE_COLLECTION', 'collections', (string)$id, $col['collection_code']);
            Helpers::jsonResponse(['success' => true]);
        }
        if ($path === '/admin/expenses' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $amount = round((float)($b['amount'] ?? 0), 2);
            if (empty($b['title']) || $amount <= 0) Helpers::jsonResponse(['error' => 'Gider adı ve geçerli tutar zorunludur.'], 400);
            $accId = (int)($b['account_id'] ?? (($b['payment_method'] ?? '') === 'cash' ? 1 : 2));
            $expCode = 'GID-' . strtoupper(bin2hex(random_bytes(3)));
            $db->prepare("INSERT INTO expenses (expense_code, title, category, expense_date, amount, vat_amount, payment_method, account_id, description, job_id, customer_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')")
                ->execute([$expCode, trim((string)$b['title']), (string)($b['category'] ?? 'Genel Gider'), (string)($b['expense_date'] ?? date('Y-m-d')), $amount, round((float)($b['vat_amount'] ?? 0), 2), (string)($b['payment_method'] ?? 'cash'), $accId, (string)($b['description'] ?? ''), !empty($b['job_id']) ? (int)$b['job_id'] : null, !empty($b['customer_id']) ? (int)$b['customer_id'] : null]);
            $expId = (int)$db->lastInsertId();
            $db->prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?')->execute([$amount, $accId]);
            $db->prepare('INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$accId, 'outflow', $amount, 'expense', $expId, $expCode . ' — ' . $b['title']]);
            if (!empty($b['job_id'])) {
                $db->prepare('UPDATE jobs SET expenses_total = expenses_total + ? WHERE id = ?')->execute([$amount, (int)$b['job_id']]);
            }
            Helpers::audit($db, $actor, 'CREATE_EXPENSE', 'expenses', (string)$expId, $expCode);
            Helpers::jsonResponse(['id' => $expId, 'expense_code' => $expCode], 201);
        }
        if ($path === '/admin/accounts/transfer' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $from = (int)($b['fromAccountId'] ?? 0);
            $to = (int)($b['toAccountId'] ?? 0);
            $amt = round((float)($b['amount'] ?? 0), 2);
            if ($from <= 0 || $to <= 0 || $from === $to || $amt <= 0) Helpers::jsonResponse(['error' => 'Farklı iki hesap ve geçerli transfer tutarı seçiniz.'], 400);
            $db->prepare('UPDATE cash_bank_accounts SET balance = balance - ? WHERE id = ?')->execute([$amt, $from]);
            $db->prepare('UPDATE cash_bank_accounts SET balance = balance + ? WHERE id = ?')->execute([$amt, $to]);
            $desc = (string)($b['description'] ?? 'Hesaplar arası transfer');
            $db->prepare("INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, description) VALUES (?, 'transfer_out', ?, 'transfer', ?)")->execute([$from, $amt, $desc]);
            $db->prepare("INSERT INTO account_transactions (account_id, tx_type, amount, reference_type, description) VALUES (?, 'transfer_in', ?, 'transfer', ?)")->execute([$to, $amt, $desc]);
            Helpers::audit($db, $actor, 'ACCOUNT_TRANSFER', 'cash_bank_accounts', "$from->$to", "$amt TL");
            Helpers::jsonResponse(['success' => true]);
        }

        // 9. CMS Pages
        if ($path === '/admin/pages' && $method === 'GET') {
            Helpers::jsonResponse(['pages' => $db->query('SELECT * FROM cms_pages ORDER BY sort_order ASC, id ASC')->fetchAll()]);
        }
        if ($path === '/admin/pages' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            if (empty($b['title']) || empty($b['content'])) Helpers::jsonResponse(['error' => 'Sayfa başlığı ve içeriği zorunludur.'], 400);
            $slug = Helpers::slugify((string)($b['slug'] ?? $b['title'])) ?: ('sayfa-' . time());
            $db->prepare('INSERT INTO cms_pages (title, slug, menu_label, show_in_menu, sort_order, section_type, summary, content, seo_title, seo_description, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([trim((string)$b['title']), $slug, trim((string)($b['menu_label'] ?? $b['title'])), !empty($b['show_in_menu']) ? 1 : 0, (int)($b['sort_order'] ?? 99), (string)($b['section_type'] ?? 'corporate'), (string)($b['summary'] ?? ''), (string)$b['content'], (string)($b['seo_title'] ?? ($b['title'] . ' | ULC İş Güvenliği')), (string)($b['seo_description'] ?? ''), ($b['is_active'] ?? 1) ? 1 : 0]);
            $id = (int)$db->lastInsertId();
            Helpers::audit($db, $actor, 'CREATE_PAGE', 'cms_pages', (string)$id, (string)$b['title']);
            Helpers::jsonResponse(['id' => $id], 201);
        }
        if (preg_match('#^/admin/pages/(\d+)$#', $path, $m)) {
            $id = (int)$m[1];
            if ($method === 'PUT') {
                $b = Helpers::readJsonBody();
                $db->prepare('UPDATE cms_pages SET title=?, menu_label=?, show_in_menu=?, sort_order=?, summary=?, content=?, seo_title=?, seo_description=?, is_active=? WHERE id=?')
                    ->execute([trim((string)($b['title'] ?? '')), trim((string)($b['menu_label'] ?? $b['title'] ?? '')), !empty($b['show_in_menu']) ? 1 : 0, (int)($b['sort_order'] ?? 0), (string)($b['summary'] ?? ''), (string)($b['content'] ?? ''), (string)($b['seo_title'] ?? ''), (string)($b['seo_description'] ?? ''), !empty($b['is_active']) ? 1 : 0, $id]);
                Helpers::audit($db, $actor, 'UPDATE_PAGE', 'cms_pages', (string)$id, (string)($b['title'] ?? ''));
                Helpers::jsonResponse(['success' => true]);
            }
            if ($method === 'DELETE') {
                $db->prepare('DELETE FROM cms_pages WHERE id = ?')->execute([$id]);
                Helpers::audit($db, $actor, 'DELETE_PAGE', 'cms_pages', (string)$id, 'Sayfa silindi');
                Helpers::jsonResponse(['success' => true]);
            }
        }

        // 10. Settings, Logo Upload, Notifications, Templates, Staff Users
        if ($path === '/admin/settings' && $method === 'GET') {
            $rows = $db->query('SELECT key_name, value_json FROM settings')->fetchAll();
            $map = [];
            foreach ($rows as $r) $map[$r['key_name']] = json_decode((string)$r['value_json'], true);
            Helpers::jsonResponse([
                'settings' => $map,
                'templates' => $db->query('SELECT * FROM notification_templates ORDER BY channel, id')->fetchAll(),
                'logs' => $db->query('SELECT * FROM notification_logs ORDER BY id DESC LIMIT 30')->fetchAll(),
                'users' => $db->query('SELECT id, username, email, full_name, role, is_active, created_at FROM users ORDER BY id ASC')->fetchAll(),
                'auditLogs' => $db->query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40')->fetchAll(),
            ]);
        }
        if ($path === '/admin/settings/upload-logo' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $filename = (string)($b['filename'] ?? '');
            $dataBase64 = (string)($b['dataBase64'] ?? '');
            $ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
            if (!in_array($ext, ['png', 'jpg', 'jpeg', 'webp', 'svg'], true)) {
                Helpers::jsonResponse(['error' => 'Yalnızca PNG, JPG, WEBP veya SVG logo dosyaları yüklenebilir.'], 400);
            }
            $clean = preg_replace('#^data:image/[a-zA-Z0-9+]+;base64,#', '', $dataBase64) ?? '';
            $bin = base64_decode($clean, true);
            if ($bin === false || strlen($bin) > 2 * 1024 * 1024) {
                Helpers::jsonResponse(['error' => 'Geçersiz dosya veya 2 MB sınırını aşıyor.'], 400);
            }
            $uploadDir = dirname(__DIR__, 2) . '/uploads';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
            $safeName = 'logo_' . time() . '.' . $ext;
            file_put_contents($uploadDir . '/' . $safeName, $bin);
            $logoUrl = '/uploads/' . $safeName;
            $row = $db->query("SELECT value_json FROM settings WHERE key_name = 'site'")->fetch();
            $site = $row ? (json_decode((string)$row['value_json'], true) ?: []) : [];
            $site['logoUrl'] = $logoUrl;
            $db->prepare('INSERT INTO settings (key_name, value_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE value_json = VALUES(value_json)')
                ->execute(['site', json_encode($site, JSON_UNESCAPED_UNICODE)]);
            Helpers::audit($db, $actor, 'UPLOAD_LOGO', 'settings', 'site', $logoUrl);
            Helpers::jsonResponse(['logoUrl' => $logoUrl]);
        }
        if (preg_match('#^/admin/settings/([a-zA-Z0-9_]+)$#', $path, $m) && $method === 'PUT') {
            $key = $m[1];
            if (!in_array($key, ['site', 'seo', 'payment', 'sms', 'smtp', 'cargo', 'jobStatuses'], true)) {
                Helpers::jsonResponse(['error' => 'Geçersiz ayar anahtarı.'], 400);
            }
            $b = Helpers::readJsonBody();
            $db->prepare('INSERT INTO settings (key_name, value_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE value_json = VALUES(value_json)')
                ->execute([$key, json_encode($b, JSON_UNESCAPED_UNICODE)]);
            Helpers::audit($db, $actor, 'UPDATE_SETTING', 'settings', $key, "$key ayarları güncellendi");
            Helpers::jsonResponse(['success' => true]);
        }
        if ($path === '/admin/notifications/test' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $ch = (string)($b['channel'] ?? '');
            $rec = trim((string)($b['recipient'] ?? ''));
            if ($rec === '' || !in_array($ch, ['sms', 'email'], true)) Helpers::jsonResponse(['error' => 'Kanal ve alıcı zorunludur.'], 400);
            $db->prepare('INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$ch, $rec, $ch . '_manual_test', $ch === 'email' ? 'ULC İş Güvenliği SMTP Test E-postası' : '', (string)($b['message'] ?? 'Test kaydı'), 'logged_test']);
            Helpers::jsonResponse(['success' => true, 'note' => strtoupper($ch) . ' test kaydı loglandı.']);
        }
        if (preg_match('#^/admin/templates/(\d+)$#', $path, $m) && $method === 'PUT') {
            $id = (int)$m[1];
            $b = Helpers::readJsonBody();
            $db->prepare('UPDATE notification_templates SET subject = ?, body = ? WHERE id = ?')
                ->execute([(string)($b['subject'] ?? ''), (string)($b['body'] ?? ''), $id]);
            Helpers::jsonResponse(['success' => true]);
        }
        if ($path === '/admin/users' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            if (empty($b['username']) || empty($b['email']) || empty($b['fullName']) || strlen((string)($b['password'] ?? '')) < 8) {
                Helpers::jsonResponse(['error' => 'Tüm alanlar ve en az 8 karakterli parola zorunludur.'], 400);
            }
            $role = in_array($b['role'] ?? '', ['admin', 'staff'], true) ? $b['role'] : 'staff';
            $db->prepare('INSERT INTO users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)')
                ->execute([strtolower(trim((string)$b['username'])), strtolower(trim((string)$b['email'])), trim((string)$b['fullName']), Security::hashPassword((string)$b['password']), $role]);
            Helpers::jsonResponse(['id' => (int)$db->lastInsertId()], 201);
        }
        if ($path === '/admin/backup/export' && $method === 'GET') {
            header('Content-Type: application/sql; charset=utf-8');
            header('Content-Disposition: attachment; filename="ulc_mysql_yedek_' . date('Y-m-d') . '.sql"');
            echo BackupModule::exportSql($db);
            exit;
        }
        if ($path === '/admin/backup/import' && $method === 'POST') {
            $b = Helpers::readJsonBody();
            $res = BackupModule::importSql($db, (string)($b['sqlContent'] ?? ''));
            if (!$res['valid']) Helpers::jsonResponse(['error' => $res['reason'] ?? 'Geri yükleme başarısız'], 400);
            Helpers::audit($db, $actor, 'IMPORT_SQL', 'database', 'mysql', 'Yedek geri yüklendi');
            Helpers::jsonResponse(['success' => true]);
        }

        return false;
    }
}
