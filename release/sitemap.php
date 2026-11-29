<?php
declare(strict_types=1);

header('Content-Type: application/xml; charset=utf-8');
$configPath = __DIR__ . '/config/config.php';
$baseUrl = 'https://ulcisguvenligi.com';
$urls = ['/', '/store', '/mevzuat'];

if (file_exists($configPath)) {
    $cfg = require $configPath;
    $baseUrl = rtrim((string)($cfg['app']['url'] ?? $baseUrl), '/');
    require_once __DIR__ . '/core/Database.php';
    try {
        $db = \ULC\Core\Database::connect($cfg['db']);
        foreach ($db->query('SELECT slug FROM cms_pages WHERE is_active = 1')->fetchAll() as $p) {
            $urls[] = '/sayfa/' . $p['slug'];
        }
        foreach ($db->query('SELECT slug FROM products WHERE is_active = 1')->fetchAll() as $pr) {
            $urls[] = '/store/urun/' . $pr['slug'];
        }
    } catch (\Throwable $e) {
    }
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $u) {
    echo '  <url><loc>' . htmlspecialchars($baseUrl . $u, ENT_XML1) . "</loc></url>\n";
}
echo '</urlset>';
