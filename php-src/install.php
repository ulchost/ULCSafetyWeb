<?php
declare(strict_types=1);

/**
 * ULC İŞ GÜVENLİĞİ - Paylaşımlı Hosting Kurulum Sihirbazı (install.php)
 */

$lockFile = __DIR__ . '/config/.installed.lock';
$configFile = __DIR__ . '/config/config.php';

if (file_exists($lockFile) && file_exists($configFile)) {
    http_response_code(403);
    echo '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Kurulum Kilitli</title></head><body style="font-family:sans-serif;max-width:600px;margin:60px auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;"><h2>Kurulum Zaten Tamamlandı</h2><p>Güvenlik nedeniyle kurulum sihirbazı kilitlenmiştir. Yeniden kurulum yapmak için FTP üzerinden <code>config/.installed.lock</code> dosyasını kaldırmanız gerekir.</p><a href="/">Ana Sayfaya Git</a></body></html>';
    exit;
}

$phpOk = version_compare(PHP_VERSION, '8.0.0', '>=');
$extensions = ['pdo', 'pdo_mysql', 'mbstring', 'json', 'openssl', 'fileinfo'];
$extStatus = [];
foreach ($extensions as $ext) {
    $extStatus[$ext] = extension_loaded($ext);
}
$writableDirs = [
    __DIR__ . '/config',
    __DIR__ . '/uploads',
];
$dirStatus = [];
foreach ($writableDirs as $d) {
    if (!is_dir($d)) {
        @mkdir($d, 0755, true);
    }
    $dirStatus[basename($d)] = is_writable($d);
}

$allPrechecksOk = $phpOk && !in_array(false, $extStatus, true) && !in_array(false, $dirStatus, true);

$error = '';
$success = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $allPrechecksOk) {
    $dbHost = trim($_POST['db_host'] ?? 'localhost');
    $dbName = trim($_POST['db_name'] ?? '');
    $dbUser = trim($_POST['db_user'] ?? '');
    $dbPass = (string)($_POST['db_pass'] ?? '');
    $siteName = trim($_POST['site_name'] ?? 'ULC İŞ GÜVENLİĞİ');
    $siteUrl = rtrim(trim($_POST['site_url'] ?? ''), '/');
    $adminName = trim($_POST['admin_name'] ?? '');
    $adminUser = strtolower(trim($_POST['admin_user'] ?? 'admin'));
    $adminEmail = strtolower(trim($_POST['admin_email'] ?? 'info@ulcmedya.com'));
    $adminPass = (string)($_POST['admin_pass'] ?? '');

    if ($dbName === '' || $dbUser === '' || $adminName === '' || strlen($adminPass) < 8) {
        $error = 'Lütfen tüm zorunlu veritabanı ve yönetici alanlarını doldurun (parola en az 8 karakter).';
    } else {
        try {
            $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $dbHost, $dbName);
            $pdo = new PDO($dsn, $dbUser, $dbPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);

            $schemaPath = __DIR__ . '/sql/schema.sql';
            if (!file_exists($schemaPath)) {
                throw new RuntimeException('sql/schema.sql bulunamadı.');
            }
            $schemaSql = (string)file_get_contents($schemaPath);
            $pdo->exec($schemaSql);

            require_once __DIR__ . '/core/Seeder.php';
            \ULC\Core\Seeder::seedDefaults($pdo, $siteName, $siteUrl);

            // Create initial super admin
            $hash = password_hash($adminPass, PASSWORD_DEFAULT);
            $stmtUser = $pdo->prepare('INSERT INTO users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), full_name = VALUES(full_name)');
            $stmtUser->execute([$adminUser, $adminEmail, $adminName, $hash, 'super_admin']);

            // Write config/config.php
            $sessionSecret = bin2hex(random_bytes(32));
            $configPhp = "<?php\ndeclare(strict_types=1);\n\nreturn " . var_export([
                'db' => [
                    'host' => $dbHost,
                    'name' => $dbName,
                    'user' => $dbUser,
                    'pass' => $dbPass,
                    'charset' => 'utf8mb4',
                ],
                'app' => [
                    'name' => $siteName,
                    'url' => $siteUrl,
                    'timezone' => 'Europe/Istanbul',
                    'session_secret' => $sessionSecret,
                ],
            ], true) . ";\n";

            file_put_contents($configFile, $configPhp);
            file_put_contents($lockFile, 'installed:' . date('c'));
            $success = true;
        } catch (\Throwable $e) {
            $error = 'Kurulum hatası: ' . htmlspecialchars($e->getMessage(), ENT_QUOTES, 'UTF-8');
        }
    }
}
?>
<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ULC İş Güvenliği — Kurulum Sihirbazı</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 24px; }
    .card { max-width: 720px; margin: 24px auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px; color: #334155; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
    .btn { background: #f59e0b; color: #0f172a; border: none; padding: 12px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px; margin-top: 16px; }
    .ok { color: #15803d; font-weight: 600; }
    .err { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>ULC İş Güvenliği — Kurulum Sihirbazı</h1>
    <p style="font-size:13px;color:#475569;">Paylaşımlı hosting (PHP & MySQL) ortamı için veritabanı, sistem yapılandırması ve yönetici hesabı kurulumu.</p>

    <h3>1. Sunucu ve İzin Kontrolleri</h3>
    <ul style="font-size:13px;line-height:1.7;">
      <li>PHP Sürümü (<?= PHP_VERSION ?>): <span class="<?= $phpOk ? 'ok' : '' ?>"><?= $phpOk ? 'Uygun' : 'PHP 8.0+ Gerekli' ?></span></li>
      <?php foreach ($extStatus as $ext => $ok): ?>
        <li>Eklenti <code><?= $ext ?></code>: <span class="<?= $ok ? 'ok' : '' ?>"><?= $ok ? 'Aktif' : 'Eksik' ?></span></li>
      <?php endforeach; ?>
      <?php foreach ($dirStatus as $dir => $ok): ?>
        <li>Klasör Yazma İzni <code><?= $dir ?>/</code>: <span class="<?= $ok ? 'ok' : '' ?>"><?= $ok ? 'Yazılabilir' : 'Yazılamıyor' ?></span></li>
      <?php endforeach; ?>
    </ul>

    <?php if ($error): ?>
      <div class="err"><?= $error ?></div>
    <?php endif; ?>

    <?php if ($success): ?>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:16px;border-radius:8px;font-size:14px;">
        <strong>Kurulum Başarıyla Tamamlandı!</strong>
        <p><code>config/config.php</code> oluşturuldu, MySQL tabloları kuruldu ve kurulum kilidi (<code>config/.installed.lock</code>) aktifleştirildi.</p>
        <a href="/" style="display:inline-block;margin-right:12px;font-weight:700;">Ana Sayfaya Git</a>
        <a href="/#/admin" style="font-weight:700;">Yönetim Paneline Giriş Yap</a>
      </div>
    <?php elseif ($allPrechecksOk): ?>
      <form method="post">
        <h3>2. MySQL Veritabanı Bilgileri</h3>
        <div class="grid">
          <div><label>Veritabanı Host</label><input name="db_host" value="localhost" required></div>
          <div><label>Veritabanı Adı</label><input name="db_name" value="u988165477_ulcisguvenligi" required></div>
          <div><label>Veritabanı Kullanıcı Adı</label><input name="db_user" value="u988165477_ulcisguvenligi" required></div>
          <div><label>Veritabanı Şifresi</label><input type="password" name="db_pass"></div>
        </div>

        <h3>3. Site ve İlk Yönetici Bilgileri</h3>
        <div class="grid">
          <div><label>Site Adı</label><input name="site_name" value="ULC İŞ GÜVENLİĞİ" required></div>
          <div><label>Site Adresi (URL)</label><input name="site_url" value="https://<?= htmlspecialchars($_SERVER['HTTP_HOST'] ?? 'ulcisguvenligi.com', ENT_QUOTES) ?>"></div>
          <div><label>Yönetici Ad Soyad</label><input name="admin_name" required></div>
          <div><label>Yönetici Kullanıcı Adı</label><input name="admin_user" value="admin" required></div>
          <div><label>Yönetici E-posta</label><input type="email" name="admin_email" value="info@ulcmedya.com" required></div>
          <div><label>Yönetici Parolası (Min 8 karakter)</label><input type="password" name="admin_pass" minlength="8" required></div>
        </div>
        <button type="submit" class="btn">Kurulumu Başlat ve Veritabanını Kur</button>
      </form>
    <?php endif; ?>
  </div>
</body>
</html>
